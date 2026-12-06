import { CctvCamera } from "@dataTypes/cctv.types";
import { BadGatewayError, GatewayTimeoutError } from "@utils/errors";
import {
  MADIUN_REGION_CODE,
  MADIUN_SOURCE_PAGE_URL,
  MADIUN_WS_BASE_URL,
} from "./madiun.constants";
import { MadiunRawLocation } from "./madiun.types";

const cleanText = (value: unknown): string =>
  String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();

export const mapMadiunLocationsToCameras = (
  locations: MadiunRawLocation[]
): CctvCamera[] => {
  const seenIds = new Set<string>();
  const cameras: CctvCamera[] = [];

  for (const loc of locations) {
    const locName = cleanText(loc?.name);
    const locAddress = cleanText(loc?.address);
    const camList = Array.isArray(loc?.cameras) ? loc.cameras : [];

    for (const cam of camList) {
      const id = cleanText(cam?.id);
      const code = cleanText(cam?.code);
      if (!id || seenIds.has(id)) continue;

      const wsUrl =
        cleanText(cam?.ws_streamer) ||
        (code ? `${MADIUN_WS_BASE_URL}/${encodeURIComponent(code)}` : "");
      if (!wsUrl || !/^wss?:\/\//i.test(wsUrl)) {
        continue;
      }

      seenIds.add(id);

      const camName = cleanText(cam?.name) || code || `CCTV Madiun ${id}`;
      const displayName =
        locName && !camName.toLowerCase().includes(locName.toLowerCase())
          ? `${locName} - ${camName}`
          : camName;

      // Intentionally omit `rtsp` and `rtsp_low` so internal LAN RTSP credentials/IPs are never cached or exposed.
      cameras.push({
        id,
        region: MADIUN_REGION_CODE,
        name: displayName,
        lat: null,
        lng: null,
        streamUrl: wsUrl,
        sourcePageUrl: MADIUN_SOURCE_PAGE_URL,
        agency: "Diskominfo Kota Madiun",
        raw: {
          streamProtocol: "ws-jsmpeg",
          code: code || null,
          locationId: loc.id,
          locationName: locName || null,
          address: locAddress || null,
          ping: Boolean(cam.ping),
        },
      });
    }
  }

  return cameras;
};

const stripJsmpegHeaderToMpegTs = (raw: Buffer): Buffer => {
  // JSMpeg streams begin with an 8-byte "jsmp" header followed by 188-byte MPEG-TS packets (0x47 sync byte).
  for (let i = 0; i < Math.min(raw.length, 4096); i++) {
    if (raw[i] === 0x47 && (i + 188 >= raw.length || raw[i + 188] === 0x47)) {
      return raw.subarray(i);
    }
  }
  return raw;
};

export interface WsJsmpegCollectOptions {
  wsUrl: string;
  collectDurationMs: number;
  firstFrameTimeoutMs: number;
  stopWhenBytesAtLeast?: number;
  minCollectMs?: number;
}

/**
 * Connects to a JSMpeg WebSocket stream (`wss://cctv.villabs.id/streamer-jsmpeg/streamer/{code}`),
 * strips the 8-byte `jsmp` prefix, and returns clean MPEG-TS bytes for FFmpeg.
 */
export const collectWebSocketJsmpegBuffer = ({
  wsUrl,
  collectDurationMs,
  firstFrameTimeoutMs,
  stopWhenBytesAtLeast,
  minCollectMs = 0,
}: WsJsmpegCollectOptions): Promise<Buffer> => {
  return new Promise((resolve, reject) => {
    let settled = false;
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let firstDataAt = 0;
    let collectTimer: NodeJS.Timeout | null = null;

    const ws = new WebSocket(wsUrl);
    ws.binaryType = "arraybuffer";

    const cleanup = () => {
      clearTimeout(firstFrameTimer);
      if (collectTimer) {
        clearTimeout(collectTimer);
        collectTimer = null;
      }
      try {
        if (
          ws.readyState === WebSocket.OPEN ||
          ws.readyState === WebSocket.CONNECTING
        ) {
          ws.close();
        }
      } catch {
        // Ignore teardown errors
      }
    };

    const finishSuccess = () => {
      if (settled) return;
      settled = true;
      cleanup();
      const combined = stripJsmpegHeaderToMpegTs(Buffer.concat(chunks));
      if (combined.length < 188) {
        reject(
          new BadGatewayError(
            "Kota Madiun WebSocket stream closed without sending MPEG-TS video data"
          )
        );
        return;
      }
      resolve(combined);
    };

    const finishError = (err: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    };

    const firstFrameTimer = setTimeout(() => {
      finishError(
        new GatewayTimeoutError(
          `Kota Madiun WebSocket stream produced no video frames within ${firstFrameTimeoutMs}ms`
        )
      );
    }, firstFrameTimeoutMs);

    ws.onmessage = (event) => {
      if (settled) return;
      let buf: Buffer | null = null;
      if (event.data instanceof ArrayBuffer) {
        buf = Buffer.from(event.data);
      } else if (ArrayBuffer.isView(event.data)) {
        buf = Buffer.from(
          event.data.buffer,
          event.data.byteOffset,
          event.data.byteLength
        );
      }

      if (!buf || buf.length === 0) return;

      // Ignore the initial 8-byte "jsmp" handshake header when starting the media collection timer
      const isJsmpHeader =
        chunks.length === 0 &&
        buf.length === 8 &&
        buf.subarray(0, 4).toString("ascii") === "jsmp";

      chunks.push(buf);
      totalBytes += buf.length;

      if (!isJsmpHeader && !firstDataAt) {
        firstDataAt = Date.now();
        clearTimeout(firstFrameTimer);
        collectTimer = setTimeout(finishSuccess, collectDurationMs);
      }

      if (
        firstDataAt &&
        stopWhenBytesAtLeast &&
        totalBytes >= stopWhenBytesAtLeast &&
        Date.now() - firstDataAt >= minCollectMs
      ) {
        finishSuccess();
      }
    };

    ws.onerror = () => {
      finishError(
        new BadGatewayError(
          `WebSocket error while connecting to Kota Madiun stream (${wsUrl})`
        )
      );
    };

    ws.onclose = () => {
      if (settled) return;
      if (totalBytes >= 196) {
        finishSuccess();
      } else {
        finishError(
          new BadGatewayError(
            `Kota Madiun WebSocket stream closed before sending video data (${wsUrl})`
          )
        );
      }
    };
  });
};
