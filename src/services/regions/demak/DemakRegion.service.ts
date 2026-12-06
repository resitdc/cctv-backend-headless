import axios from "axios";
import cctvListCache from "@cache/cctvList.cache";
import { getSettings } from "@config/settings";
import {
  CctvCamera,
  ClipOptions,
  MediaCaptureOutput,
  RegionInfo,
  ScreenshotOptions,
} from "@dataTypes/cctv.types";
import { BadGatewayError, BadRequestError } from "@utils/errors";
import {
  captureBufferedClip,
  captureBufferedScreenshot,
} from "@utils/mediaCapture";
import { IRegionProvider } from "../base/RegionProvider.interface";
import {
  DEMAK_PAGE_HEADERS,
  DEMAK_REGION_CODE,
  DEMAK_REGION_NAME,
  DEMAK_SOURCE_PAGE_URL,
  DEMAK_STREAM_HEADERS,
} from "./demak.constants";
import { parseDemakCamerasFromHtml } from "./demak.helpers";

interface ParsedSegment {
  url: string;
  duration: number;
}

interface ParsedPlaylist {
  initUrl: string | null;
  segments: ParsedSegment[];
  independentPartUrls: string[];
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const parseMediaPlaylist = (
  playlistText: string,
  playlistUrl: string
): ParsedPlaylist => {
  const lines = playlistText.split(/\r?\n/).map((line) => line.trim());
  let initUrl: string | null = null;
  const segments: ParsedSegment[] = [];
  const independentPartUrls: string[] = [];

  let pendingDuration = 2;
  let nextIsGap = false;

  for (const line of lines) {
    if (!line) continue;

    if (line.startsWith("#EXT-X-MAP:")) {
      const uriMatch = line.match(/URI="([^"]+)"/i);
      if (uriMatch?.[1]) {
        initUrl = new URL(uriMatch[1], playlistUrl).toString();
      }
      continue;
    }

    if (line.startsWith("#EXT-X-PART:")) {
      const uriMatch = line.match(/URI="([^"]+)"/i);
      if (uriMatch?.[1] && /INDEPENDENT=YES/i.test(line)) {
        independentPartUrls.push(new URL(uriMatch[1], playlistUrl).toString());
      }
      continue;
    }

    if (line === "#EXT-X-GAP") {
      nextIsGap = true;
      continue;
    }

    if (line.startsWith("#EXTINF:")) {
      const value = Number(line.slice(8).split(",")[0]?.trim());
      if (Number.isFinite(value) && value > 0) {
        pendingDuration = value;
      }
      continue;
    }

    if (line.startsWith("#")) continue;

    if (!nextIsGap && !/(^|\/)gap\.mp4(\?|$)/i.test(line)) {
      segments.push({
        url: new URL(line, playlistUrl).toString(),
        duration: pendingDuration,
      });
    }
    nextIsGap = false;
    pendingDuration = 2;
  }

  return { initUrl, segments, independentPartUrls };
};

export class DemakRegionService implements IRegionProvider {
  readonly regionCode = DEMAK_REGION_CODE;
  readonly regionName = DEMAK_REGION_NAME;
  readonly sourceUrl = DEMAK_SOURCE_PAGE_URL;

  getRegionInfo(): RegionInfo {
    return {
      code: this.regionCode,
      name: this.regionName,
      sourceUrl: this.sourceUrl,
    };
  }

  async listCameras(forceRefresh = false): Promise<CctvCamera[]> {
    return cctvListCache.getOrLoad(
      this.regionCode,
      forceRefresh,
      async () => {
        try {
          const response = await axios.get<string>(DEMAK_SOURCE_PAGE_URL, {
            headers: DEMAK_PAGE_HEADERS,
            responseType: "text",
            timeout: getSettings().upstream.requestTimeoutMs,
          });

          const cameras = parseDemakCamerasFromHtml(
            String(response.data ?? "")
          );
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No live HLS CCTV cameras found on Kabupaten Demak portal"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Demak CCTV list: ${error?.message || "Unknown error"}`
          );
        }
      }
    );
  }

  async getCameraById(cameraId: string): Promise<CctvCamera | null> {
    const cameras = await this.listCameras(false);
    const found = cameras.find((cam) => cam.id === cameraId);
    if (found) {
      return found;
    }

    const refreshed = await this.listCameras(true);
    return refreshed.find((cam) => cam.id === cameraId) || null;
  }

  private async fetchBinary(url: string): Promise<Buffer> {
    const res = await axios.get<ArrayBuffer>(url, {
      headers: DEMAK_STREAM_HEADERS,
      responseType: "arraybuffer",
      timeout: getSettings().upstream.requestTimeoutMs,
      validateStatus: () => true,
    });
    if (res.status !== 200 || !res.data || res.data.byteLength === 0) {
      throw new BadGatewayError(
        `Failed to fetch Demak HLS media segment (HTTP ${res.status})`
      );
    }
    return Buffer.from(res.data);
  }

  private async fetchMediaBuffer(
    streamUrl: string,
    targetDurationSeconds: number
  ): Promise<{ buffer: Buffer; inputFormat: string; inputExtension: string }> {
    const timeout = getSettings().upstream.requestTimeoutMs;
    const deadline =
      Date.now() + Math.max(6000, getSettings().capture.timeoutMs - 4000);

    // Always request master index.m3u8 first so on-demand MediaMTX muxers (dmk02) wake cleanly.
    const masterRes = await axios.get<string>(streamUrl, {
      headers: DEMAK_STREAM_HEADERS,
      responseType: "text",
      timeout,
      validateStatus: () => true,
    });

    if (
      masterRes.status !== 200 ||
      !String(masterRes.data).includes("#EXTM3U")
    ) {
      throw new BadGatewayError(
        `Demak HLS master playlist unavailable (HTTP ${masterRes.status})`
      );
    }

    const masterBody = String(masterRes.data);
    let variantUrl = streamUrl;
    if (masterBody.includes("#EXT-X-STREAM-INF")) {
      const variantLine = masterBody
        .split(/\r?\n/)
        .map((line) => line.trim())
        .find((line) => line && !line.startsWith("#"));
      if (variantLine) {
        variantUrl = new URL(variantLine, streamUrl).toString();
      }
    }

    let isFmp4 = false;
    let initBuffer: Buffer | null = null;
    const downloadedUrls = new Set<string>();
    const segmentBuffers: Buffer[] = [];
    let collectedSeconds = 0;

    while (Date.now() < deadline) {
      const playlistRes = await axios.get<string>(variantUrl, {
        headers: DEMAK_STREAM_HEADERS,
        responseType: "text",
        timeout,
        validateStatus: () => true,
      });

      if (
        playlistRes.status !== 200 ||
        !String(playlistRes.data).includes("#EXTM3U")
      ) {
        throw new BadGatewayError(
          `Demak HLS variant playlist unavailable (HTTP ${playlistRes.status})`
        );
      }

      const parsed = parseMediaPlaylist(String(playlistRes.data), variantUrl);
      if (parsed.initUrl) {
        isFmp4 = true;
        if (!initBuffer) {
          initBuffer = await this.fetchBinary(parsed.initUrl);
        }
      }

      if (targetDurationSeconds <= 1) {
        if (isFmp4 && initBuffer) {
          if (parsed.segments.length > 0) {
            const latestSeg = parsed.segments[parsed.segments.length - 1];
            const segBuf = await this.fetchBinary(latestSeg.url);
            return {
              buffer: Buffer.concat([initBuffer, segBuf]),
              inputFormat: "mp4",
              inputExtension: "mp4",
            };
          }
          if (parsed.independentPartUrls.length > 0) {
            const latestPart =
              parsed.independentPartUrls[parsed.independentPartUrls.length - 1];
            const partBuf = await this.fetchBinary(latestPart);
            return {
              buffer: Buffer.concat([initBuffer, partBuf]),
              inputFormat: "mp4",
              inputExtension: "mp4",
            };
          }
        } else if (!isFmp4 && parsed.segments.length > 0) {
          const latestSeg = parsed.segments[parsed.segments.length - 1];
          const segBuf = await this.fetchBinary(latestSeg.url);
          return {
            buffer: segBuf,
            inputFormat: "mpegts",
            inputExtension: "ts",
          };
        }
      }

      if ((!isFmp4 || initBuffer) && parsed.segments.length > 0) {
        let selected: ParsedSegment[];
        if (segmentBuffers.length === 0) {
          selected = [];
          let acc = 0;
          for (let i = parsed.segments.length - 1; i >= 0; i--) {
            selected.unshift(parsed.segments[i]);
            acc += parsed.segments[i].duration;
            if (acc >= targetDurationSeconds + 1) break;
          }
        } else {
          selected = parsed.segments.filter(
            (seg) => !downloadedUrls.has(seg.url)
          );
        }

        for (const seg of selected) {
          if (downloadedUrls.has(seg.url)) continue;
          const buf = await this.fetchBinary(seg.url);
          downloadedUrls.add(seg.url);
          segmentBuffers.push(buf);
          collectedSeconds += seg.duration;
          if (collectedSeconds >= targetDurationSeconds + 0.5) break;
        }

        if (collectedSeconds >= targetDurationSeconds) {
          return {
            buffer:
              isFmp4 && initBuffer
                ? Buffer.concat([initBuffer, ...segmentBuffers])
                : Buffer.concat(segmentBuffers),
            inputFormat: isFmp4 ? "mp4" : "mpegts",
            inputExtension: isFmp4 ? "mp4" : "ts",
          };
        }
      }

      await sleep(900);
    }

    if (segmentBuffers.length > 0 && (!isFmp4 || initBuffer)) {
      return {
        buffer:
          isFmp4 && initBuffer
            ? Buffer.concat([initBuffer, ...segmentBuffers])
            : Buffer.concat(segmentBuffers),
        inputFormat: isFmp4 ? "mp4" : "mpegts",
        inputExtension: isFmp4 ? "mp4" : "ts",
      };
    }

    throw new BadGatewayError(
      "Demak HLS stream did not yield live media segments in time"
    );
  }

  async captureScreenshot(
    camera: CctvCamera,
    options: ScreenshotOptions = {}
  ): Promise<MediaCaptureOutput> {
    if (!camera.streamUrl) {
      throw new BadRequestError(
        `Camera ${camera.id} does not have a valid stream URL`
      );
    }

    const { buffer, inputFormat, inputExtension } =
      await this.fetchMediaBuffer(camera.streamUrl, 0.5);

    return captureBufferedScreenshot({
      inputBuffer: buffer,
      inputExtension,
      inputFormat,
      format: options.format,
      width: options.width,
    });
  }

  async captureClip(
    camera: CctvCamera,
    options: ClipOptions = {}
  ): Promise<MediaCaptureOutput> {
    if (!camera.streamUrl) {
      throw new BadRequestError(
        `Camera ${camera.id} does not have a valid stream URL`
      );
    }

    const durationSeconds =
      options.durationSeconds ?? getSettings().capture.defaultClipDurationSeconds;
    const { buffer, inputFormat, inputExtension } =
      await this.fetchMediaBuffer(camera.streamUrl, durationSeconds);

    return captureBufferedClip({
      inputBuffer: buffer,
      inputExtension,
      inputFormat,
      durationSeconds,
      width: options.width,
    });
  }
}
