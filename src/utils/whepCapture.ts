import axios from "axios";
import { RTCPeerConnection, RTCRtpCodecParameters } from "werift";
import { getSettings } from "@config/settings";
import { MediaCaptureOutput, ScreenshotFormat } from "@dataTypes/cctv.types";
import { BadGatewayError, GatewayTimeoutError } from "./errors";
import {
  captureBufferedClip,
  captureBufferedScreenshot,
} from "./mediaCapture";

export interface WhepCaptureParams {
  whepUrl: string;
  headers?: Record<string, string>;
  timeoutMs?: number;
}

export interface WhepScreenshotParams extends WhepCaptureParams {
  format?: ScreenshotFormat;
  width?: number;
}

export interface WhepClipParams extends WhepCaptureParams {
  durationSeconds?: number;
  width?: number;
}

const ANNEX_B_START_CODE = Buffer.from([0x00, 0x00, 0x00, 0x01]);
const RTP_CLOCK_HZ = 90_000;

interface H264DepacketizerResult {
  annexBBuffer: Buffer;
  fps: number;
}

/**
 * Connects to a WebRTC WHEP endpoint over pure-JS `werift`, depacketizes RFC 6184
 * H.264 RTP packets (Single NAL, STAP-A, FU-A) into an Annex-B bitstream starting
 * cleanly from SPS/PPS + IDR keyframe, and tears down the WHEP session afterward.
 */
const collectWhepH264Stream = async ({
  whepUrl,
  headers,
  timeoutMs = getSettings().capture.timeoutMs,
  targetDurationSeconds,
  singleFrameOnly,
}: WhepCaptureParams & {
  targetDurationSeconds: number;
  singleFrameOnly: boolean;
}): Promise<H264DepacketizerResult> => {
  const pc = new RTCPeerConnection({
    iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
    codecs: {
      video: [
        new RTCRtpCodecParameters({
          mimeType: "video/H264",
          clockRate: RTP_CLOCK_HZ,
          rtcpFeedback: [
            { type: "nack" },
            { type: "nack", parameter: "pli" },
            { type: "ccm", parameter: "fir" },
          ],
          parameters:
            "level-asymmetry-allowed=1;packetization-mode=1;profile-level-id=42e01f",
        }),
        new RTCRtpCodecParameters({
          mimeType: "video/H264",
          clockRate: RTP_CLOCK_HZ,
          rtcpFeedback: [
            { type: "nack" },
            { type: "nack", parameter: "pli" },
          ],
          parameters:
            "level-asymmetry-allowed=1;packetization-mode=1;profile-level-id=42001f",
        }),
      ],
    },
  });

  let whepResourceUrl: string | null = null;

  try {
    const transceiver = pc.addTransceiver("video", { direction: "recvonly" });

    let spsNal: Buffer | null = null;
    let ppsNal: Buffer | null = null;
    let hasKeyFrame = false;
    let fuChunks: Buffer[] | null = null;
    const outputChunks: Buffer[] = [];

    let firstFrameTs: number | null = null;
    let lastFrameTs: number | null = null;
    let lastCountedTs: number | null = null;
    let frameCount = 0;
    let firstFrameWallMs = 0;
    let remoteSsrc: number | null = null;

    let settleResolve: (() => void) | null = null;
    let settleReject: ((err: Error) => void) | null = null;
    let settled = false;

    const finish = () => {
      if (settled) return;
      settled = true;
      settleResolve?.();
    };

    const fail = (err: Error) => {
      if (settled) return;
      settled = true;
      settleReject?.(err);
    };

    const handleNalUnit = (nal: Buffer, rtpTimestamp: number) => {
      if (nal.length === 0) return;
      const nalType = nal[0] & 0x1f;

      if (nalType === 7) {
        spsNal = Buffer.from(nal);
        if (hasKeyFrame) {
          outputChunks.push(ANNEX_B_START_CODE, spsNal);
        }
        return;
      }

      if (nalType === 8) {
        ppsNal = Buffer.from(nal);
        if (hasKeyFrame) {
          outputChunks.push(ANNEX_B_START_CODE, ppsNal);
        }
        return;
      }

      if (!hasKeyFrame) {
        if (nalType !== 5) {
          return;
        }
        hasKeyFrame = true;
        firstFrameWallMs = Date.now();
        firstFrameTs = rtpTimestamp;
        lastFrameTs = rtpTimestamp;
        lastCountedTs = rtpTimestamp;
        frameCount = 1;

        if (spsNal) {
          outputChunks.push(ANNEX_B_START_CODE, spsNal);
        }
        if (ppsNal) {
          outputChunks.push(ANNEX_B_START_CODE, ppsNal);
        }
        outputChunks.push(ANNEX_B_START_CODE, Buffer.from(nal));
        return;
      }

      // Count distinct access units (video frames) by RTP timestamp.
      if ((nalType === 1 || nalType === 5) && rtpTimestamp !== lastCountedTs) {
        lastCountedTs = rtpTimestamp;
        lastFrameTs = rtpTimestamp;
        frameCount += 1;
      }

      outputChunks.push(ANNEX_B_START_CODE, Buffer.from(nal));

      if (singleFrameOnly && frameCount >= 2) {
        finish();
        return;
      }

      if (!singleFrameOnly && firstFrameTs !== null && lastFrameTs !== null) {
        const rtpDelta = (lastFrameTs - firstFrameTs) >>> 0;
        const rtpSpanSeconds = rtpDelta / RTP_CLOCK_HZ;
        const wallSpanSeconds = (Date.now() - firstFrameWallMs) / 1000;
        if (
          rtpSpanSeconds >= targetDurationSeconds + 0.35 ||
          (wallSpanSeconds >= targetDurationSeconds + 1.0 && frameCount >= 5)
        ) {
          finish();
        }
      }
    };

    const collectionDone = new Promise<void>((resolve, reject) => {
      settleResolve = resolve;
      settleReject = reject;
    });

    pc.ontrack = (event) => {
      const track = event.track;
      track.onReceiveRtp.subscribe((rtp) => {
        if (settled) return;
        const payload = rtp.payload;
        if (!payload || payload.length === 0) return;

        if (remoteSsrc === null) {
          remoteSsrc = rtp.header.ssrc;
          void transceiver.receiver.sendRtcpPLI(remoteSsrc).catch(() => undefined);
        }

        const nalType = payload[0] & 0x1f;
        const ts = rtp.header.timestamp;

        if (nalType >= 1 && nalType <= 23) {
          fuChunks = null;
          handleNalUnit(payload, ts);
        } else if (nalType === 24) {
          // STAP-A: multiple aggregated NAL units prefixed by 2-byte big-endian length.
          fuChunks = null;
          let offset = 1;
          while (offset + 2 <= payload.length) {
            const size = payload.readUInt16BE(offset);
            offset += 2;
            if (size > 0 && offset + size <= payload.length) {
              handleNalUnit(payload.subarray(offset, offset + size), ts);
            }
            offset += size;
          }
        } else if (nalType === 28 && payload.length >= 2) {
          // FU-A: fragmented NAL unit.
          const fuIndicator = payload[0];
          const fuHeader = payload[1];
          const isStart = (fuHeader & 0x80) !== 0;
          const isEnd = (fuHeader & 0x40) !== 0;
          const origHeader = (fuIndicator & 0xe0) | (fuHeader & 0x1f);

          if (isStart) {
            fuChunks = [Buffer.from([origHeader]), Buffer.from(payload.subarray(2))];
          } else if (fuChunks) {
            fuChunks.push(Buffer.from(payload.subarray(2)));
          }

          if (isEnd && fuChunks) {
            const assembled = Buffer.concat(fuChunks);
            fuChunks = null;
            handleNalUnit(assembled, ts);
          }
        }
      });
    };

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);

    await new Promise<void>((resolve) => {
      if (pc.iceGatheringState === "complete") {
        resolve();
        return;
      }
      const gatherTimer = setTimeout(resolve, 2000);
      pc.iceGatheringStateChange.subscribe((state) => {
        if (state === "complete") {
          clearTimeout(gatherTimer);
          resolve();
        }
      });
    });

    const offerSdp = pc.localDescription?.sdp;
    if (!offerSdp) {
      throw new BadGatewayError("Failed to generate local WebRTC SDP offer");
    }

    const requestTimeout = Math.min(
      timeoutMs,
      getSettings().upstream.requestTimeoutMs
    );
    const whepRes = await axios.post<string>(whepUrl, offerSdp, {
      headers: {
        ...(headers ?? {}),
        "Content-Type": "application/sdp",
        Accept: "application/sdp",
      },
      responseType: "text",
      timeout: requestTimeout,
      validateStatus: () => true,
    });

    if (whepRes.status < 200 || whepRes.status >= 300 || !whepRes.data) {
      throw new BadGatewayError(
        `WHEP signaling endpoint returned HTTP ${whepRes.status}`
      );
    }

    if (whepRes.headers["location"]) {
      whepResourceUrl = new URL(
        String(whepRes.headers["location"]),
        whepUrl
      ).toString();
    }

    await pc.setRemoteDescription({
      type: "answer",
      sdp: String(whepRes.data),
    });

    const pliInterval = setInterval(() => {
      if (!hasKeyFrame && remoteSsrc !== null && !settled) {
        void transceiver.receiver.sendRtcpPLI(remoteSsrc).catch(() => undefined);
      }
    }, 800);

    const captureDeadlineMs = Math.max(
      5000,
      Math.min(timeoutMs - 4000, singleFrameOnly ? 10_000 : (targetDurationSeconds + 8) * 1000)
    );

    const timeoutTimer = setTimeout(() => {
      if (hasKeyFrame && outputChunks.length > 0) {
        finish();
      } else {
        fail(
          new GatewayTimeoutError(
            `WHEP stream did not yield a decodable H.264 keyframe within ${captureDeadlineMs}ms`
          )
        );
      }
    }, captureDeadlineMs);

    try {
      await collectionDone;
    } finally {
      clearInterval(pliInterval);
      clearTimeout(timeoutTimer);
    }

    if (!hasKeyFrame || outputChunks.length === 0) {
      throw new BadGatewayError("WHEP stream produced no decodable H.264 frames");
    }

    let fps = 25;
    if (firstFrameTs !== null && lastFrameTs !== null && frameCount > 1) {
      const rtpSpan = ((lastFrameTs - firstFrameTs) >>> 0) / RTP_CLOCK_HZ;
      if (rtpSpan > 0.2) {
        fps = Math.max(1, Math.min(60, (frameCount - 1) / rtpSpan));
      } else if (firstFrameWallMs > 0) {
        const wallSpan = Math.max(0.25, (Date.now() - firstFrameWallMs) / 1000);
        fps = Math.max(1, Math.min(60, frameCount / wallSpan));
      }
    }

    return {
      annexBBuffer: Buffer.concat(outputChunks),
      fps,
    };
  } finally {
    await pc.close().catch(() => undefined);
    if (whepResourceUrl) {
      await axios
        .delete(whepResourceUrl, {
          headers,
          timeout: 3000,
          validateStatus: () => true,
        })
        .catch(() => undefined);
    }
  }
};

/**
 * Captures a single live frame from a WebRTC WHEP stream (H.264) using pure-JS werift + FFmpeg.
 */
export const captureWhepScreenshot = async ({
  whepUrl,
  headers,
  format = getSettings().capture.defaultScreenshotFormat,
  width,
  timeoutMs = getSettings().capture.timeoutMs,
}: WhepScreenshotParams): Promise<MediaCaptureOutput> => {
  const { annexBBuffer } = await collectWhepH264Stream({
    whepUrl,
    headers,
    timeoutMs,
    targetDurationSeconds: 1,
    singleFrameOnly: true,
  });

  return captureBufferedScreenshot({
    inputBuffer: annexBBuffer,
    inputExtension: "h264",
    inputFormat: "h264",
    format,
    width,
    timeoutMs,
  });
};

/**
 * Captures a short MP4 video clip from a WebRTC WHEP stream (H.264) using pure-JS werift + FFmpeg.
 */
export const captureWhepClip = async ({
  whepUrl,
  headers,
  durationSeconds = getSettings().capture.defaultClipDurationSeconds,
  width,
  timeoutMs = getSettings().capture.timeoutMs,
}: WhepClipParams): Promise<MediaCaptureOutput> => {
  const { annexBBuffer, fps } = await collectWhepH264Stream({
    whepUrl,
    headers,
    timeoutMs,
    targetDurationSeconds: durationSeconds,
    singleFrameOnly: false,
  });

  return captureBufferedClip({
    inputBuffer: annexBBuffer,
    inputExtension: "h264",
    inputFormat: "h264",
    // Input `-r` overrides H.264 SPS VUI clock when IP cameras drop/halve actual live FPS.
    inputArgs: ["-r", fps.toFixed(2)],
    durationSeconds,
    width,
    timeoutMs,
  });
};
