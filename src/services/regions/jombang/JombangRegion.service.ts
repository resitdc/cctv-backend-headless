import https from "https";
import { Readable } from "stream";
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
  JOMBANG_PAGE_HEADERS,
  JOMBANG_REGION_CODE,
  JOMBANG_REGION_NAME,
  JOMBANG_SOURCE_PAGE_URL,
  JOMBANG_STREAM_HEADERS,
} from "./jombang.constants";
import {
  buildJombangSingleFrameUrl,
  parseJombangCamerasFromHtml,
} from "./jombang.helpers";

// Server serves a valid Sectigo wildcard cert (*.jombangkab.go.id) without its intermediate chain.
const JOMBANG_HTTPS_AGENT = new https.Agent({ rejectUnauthorized: false });

const JPEG_SOI = Buffer.from([0xff, 0xd8]);
const JPEG_EOI = Buffer.from([0xff, 0xd9]);

const extractCompleteJpegFrames = (rawBuffer: Buffer): Buffer[] => {
  const frames: Buffer[] = [];
  let offset = 0;

  while (offset < rawBuffer.length) {
    const start = rawBuffer.indexOf(JPEG_SOI, offset);
    if (start === -1) break;
    const end = rawBuffer.indexOf(JPEG_EOI, start + 2);
    if (end === -1) break;
    frames.push(rawBuffer.subarray(start, end + 2));
    offset = end + 2;
  }

  return frames;
};

export class JombangRegionService implements IRegionProvider {
  readonly regionCode = JOMBANG_REGION_CODE;
  readonly regionName = JOMBANG_REGION_NAME;
  readonly sourceUrl = JOMBANG_SOURCE_PAGE_URL;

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
          const response = await axios.get<string>(JOMBANG_SOURCE_PAGE_URL, {
            headers: JOMBANG_PAGE_HEADERS,
            responseType: "text",
            httpsAgent: JOMBANG_HTTPS_AGENT,
            timeout: getSettings().upstream.requestTimeoutMs,
          });

          const cameras = parseJombangCamerasFromHtml(
            String(response.data ?? "")
          );
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on Kabupaten Jombang CCTV page"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Jombang CCTV list: ${error?.message || "Unknown error"}`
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

  private async fetchSingleJpeg(streamUrl: string): Promise<Buffer> {
    const singleUrl = buildJombangSingleFrameUrl(streamUrl);
    const res = await axios.get<ArrayBuffer>(singleUrl, {
      headers: JOMBANG_STREAM_HEADERS,
      responseType: "arraybuffer",
      httpsAgent: JOMBANG_HTTPS_AGENT,
      timeout: getSettings().capture.timeoutMs,
      validateStatus: () => true,
    });

    if (res.status !== 200) {
      throw new BadGatewayError(
        `ZoneMinder snapshot returned HTTP ${res.status}`
      );
    }

    const buffer = Buffer.from(res.data);
    if (buffer.length <= 2 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
      throw new BadGatewayError("ZoneMinder snapshot did not return valid JPEG");
    }

    return buffer;
  }

  private async collectMjpegFrames(
    streamUrl: string,
    durationSeconds: number
  ): Promise<{ buffer: Buffer; fps: number }> {
    const timeoutMs = getSettings().capture.timeoutMs;
    const collectMs = Math.min(
      Math.max(2000, timeoutMs - 5000),
      Math.ceil((durationSeconds + 0.6) * 1000)
    );

    const controller = new AbortController();
    const res = await axios.get<Readable>(streamUrl, {
      headers: JOMBANG_STREAM_HEADERS,
      responseType: "stream",
      httpsAgent: JOMBANG_HTTPS_AGENT,
      signal: controller.signal,
      timeout: Math.min(10000, timeoutMs),
      validateStatus: () => true,
    });

    if (res.status !== 200) {
      controller.abort();
      throw new BadGatewayError(
        `ZoneMinder MJPEG stream returned HTTP ${res.status}`
      );
    }

    const chunks: Buffer[] = [];
    let firstByteAt = 0;

    await new Promise<void>((resolve, reject) => {
      let settled = false;
      let stopTimer: NodeJS.Timeout | null = null;

      const finish = () => {
        if (settled) return;
        settled = true;
        clearTimeout(firstDataTimer);
        if (stopTimer) clearTimeout(stopTimer);
        controller.abort();
        res.data.destroy();
        resolve();
      };

      const fail = (err: Error) => {
        if (settled) return;
        settled = true;
        clearTimeout(firstDataTimer);
        if (stopTimer) clearTimeout(stopTimer);
        controller.abort();
        res.data.destroy();
        reject(err);
      };

      const firstDataTimer = setTimeout(() => {
        fail(
          new BadGatewayError(
            "ZoneMinder MJPEG stream produced no data before timeout"
          )
        );
      }, Math.min(8000, timeoutMs));

      res.data.on("data", (chunk: Buffer) => {
        if (settled) return;
        if (!firstByteAt) {
          firstByteAt = Date.now();
          clearTimeout(firstDataTimer);
          stopTimer = setTimeout(finish, collectMs);
        }
        chunks.push(Buffer.from(chunk));
      });

      res.data.on("end", finish);
      res.data.on("close", finish);
      res.data.on("error", (err: any) => {
        if (settled || err?.code === "ERR_CANCELED" || err?.name === "AbortError") {
          finish();
          return;
        }
        fail(
          new BadGatewayError(
            `ZoneMinder MJPEG stream error: ${err?.message || "Unknown error"}`
          )
        );
      });
    });

    const elapsedSeconds = Math.max(
      0.5,
      (Date.now() - (firstByteAt || Date.now())) / 1000
    );
    const frames = extractCompleteJpegFrames(Buffer.concat(chunks));
    if (frames.length === 0) {
      throw new BadGatewayError(
        "ZoneMinder MJPEG stream returned no complete JPEG frames"
      );
    }

    const fps = Math.max(1, Math.min(30, frames.length / elapsedSeconds));
    return {
      buffer: Buffer.concat(frames),
      fps,
    };
  }

  private async withTokenRefreshRetry<T>(
    camera: CctvCamera,
    fn: (streamUrl: string) => Promise<T>
  ): Promise<T> {
    try {
      return await fn(camera.streamUrl);
    } catch (firstError) {
      const refreshed = await this.listCameras(true);
      const updated = refreshed.find((cam) => cam.id === camera.id);
      if (!updated?.streamUrl || updated.streamUrl === camera.streamUrl) {
        throw firstError;
      }
      return fn(updated.streamUrl);
    }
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

    const format =
      options.format || getSettings().capture.defaultScreenshotFormat;

    return this.withTokenRefreshRetry(camera, async (streamUrl) => {
      const jpegBuffer = await this.fetchSingleJpeg(streamUrl);
      if (format === "jpeg" && !options.width) {
        return {
          buffer: jpegBuffer,
          mimeType: "image/jpeg",
          extension: "jpg",
          sizeBytes: jpegBuffer.length,
          capturedAt: new Date().toISOString(),
        };
      }

      return captureBufferedScreenshot({
        inputBuffer: jpegBuffer,
        inputExtension: "jpg",
        format,
        width: options.width,
      });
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

    return this.withTokenRefreshRetry(camera, async (streamUrl) => {
      const { buffer, fps } = await this.collectMjpegFrames(
        streamUrl,
        durationSeconds
      );
      return captureBufferedClip({
        inputBuffer: buffer,
        inputExtension: "mjpg",
        inputFormat: "mjpeg",
        inputArgs: ["-framerate", fps.toFixed(2)],
        durationSeconds,
        width: options.width,
      });
    });
  }
}
