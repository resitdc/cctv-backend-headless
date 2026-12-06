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
  KENDAL_API_HEADERS,
  KENDAL_HEALTH_API_URL,
  KENDAL_REGION_CODE,
  KENDAL_REGION_NAME,
  KENDAL_SOURCE_PAGE_URL,
  KENDAL_STREAM_HEADERS,
} from "./kendal.constants";
import { mapKendalCameras } from "./kendal.helpers";
import { KendalHealthApiResponse } from "./kendal.types";

// Host serves a valid certificate without its intermediate chain.
const KENDAL_HTTPS_AGENT = new https.Agent({ rejectUnauthorized: false });

const JPEG_SOI = Buffer.from([0xff, 0xd8]);
const JPEG_EOI = Buffer.from([0xff, 0xd9]);

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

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

export class KendalRegionService implements IRegionProvider {
  readonly regionCode = KENDAL_REGION_CODE;
  readonly regionName = KENDAL_REGION_NAME;
  readonly sourceUrl = KENDAL_SOURCE_PAGE_URL;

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
          const response = await axios.get<KendalHealthApiResponse>(
            KENDAL_HEALTH_API_URL,
            {
              headers: KENDAL_API_HEADERS,
              httpsAgent: KENDAL_HTTPS_AGENT,
              timeout: getSettings().upstream.requestTimeoutMs,
            }
          );

          const items = Array.isArray(response.data?.cameras)
            ? response.data.cameras
            : [];
          const cameras = mapKendalCameras(items);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on Kabupaten Kendal health API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Kendal CCTV list: ${error?.message || "Unknown error"}`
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

  private isSnapshotMode(camera: CctvCamera): boolean {
    const raw = (camera.raw ?? {}) as Record<string, unknown>;
    return (
      String(raw.streamType ?? "").toLowerCase() === "rtsp_snapshot" ||
      /\.jpe?g(\?|$)/i.test(camera.streamUrl)
    );
  }

  private async fetchSnapshotJpeg(streamUrl: string): Promise<Buffer> {
    const url = new URL(streamUrl);
    url.searchParams.set("t", String(Date.now()));

    const res = await axios.get<ArrayBuffer>(url.toString(), {
      headers: KENDAL_STREAM_HEADERS,
      responseType: "arraybuffer",
      httpsAgent: KENDAL_HTTPS_AGENT,
      timeout: getSettings().upstream.requestTimeoutMs,
      validateStatus: () => true,
    });

    if (res.status !== 200) {
      throw new BadGatewayError(
        `Kendal snapshot endpoint returned HTTP ${res.status}`
      );
    }

    const buffer = Buffer.from(res.data);
    if (buffer.length <= 2 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
      throw new BadGatewayError("Kendal snapshot did not return valid JPEG");
    }

    return buffer;
  }

  private async collectMjpegFrames(
    streamUrl: string,
    durationSeconds: number,
    singleFrameOnly = false
  ): Promise<{ buffer: Buffer; fps: number }> {
    const timeoutMs = getSettings().capture.timeoutMs;
    const collectMs = Math.min(
      Math.max(2000, timeoutMs - 5000),
      Math.ceil((durationSeconds + 0.6) * 1000)
    );

    const controller = new AbortController();
    const res = await axios.get<Readable>(streamUrl, {
      headers: KENDAL_STREAM_HEADERS,
      responseType: "stream",
      httpsAgent: KENDAL_HTTPS_AGENT,
      signal: controller.signal,
      timeout: Math.min(10000, timeoutMs),
      validateStatus: () => true,
    });

    if (res.status !== 200) {
      controller.abort();
      throw new BadGatewayError(
        `Kendal MJPEG stream returned HTTP ${res.status}`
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
            "Kendal MJPEG stream produced no data before timeout"
          )
        );
      }, Math.min(8000, timeoutMs));

      res.data.on("data", (chunk: Buffer) => {
        if (settled) return;
        if (!firstByteAt) {
          firstByteAt = Date.now();
          clearTimeout(firstDataTimer);
          stopTimer = setTimeout(finish, singleFrameOnly ? 6000 : collectMs);
        }
        chunks.push(Buffer.from(chunk));
        if (singleFrameOnly) {
          const combined = Buffer.concat(chunks);
          const frames = extractCompleteJpegFrames(combined);
          if (frames.length > 0) {
            finish();
          }
        }
      });

      res.data.on("end", finish);
      res.data.on("close", finish);
      res.data.on("error", (err: any) => {
        if (
          settled ||
          err?.code === "ERR_CANCELED" ||
          err?.name === "AbortError"
        ) {
          finish();
          return;
        }
        fail(
          new BadGatewayError(
            `Kendal MJPEG stream error: ${err?.message || "Unknown error"}`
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
        "Kendal MJPEG stream returned no complete JPEG frames"
      );
    }

    if (singleFrameOnly) {
      return { buffer: frames[0], fps: 1 };
    }

    const fps = Math.max(1, Math.min(30, frames.length / elapsedSeconds));
    return {
      buffer: Buffer.concat(frames),
      fps,
    };
  }

  private async collectPolledSnapshots(
    streamUrl: string,
    durationSeconds: number
  ): Promise<{ buffer: Buffer; fps: number }> {
    const startMs = Date.now();
    const targetMs = Math.ceil((durationSeconds + 0.5) * 1000);
    const frames: Buffer[] = [];

    while (Date.now() - startMs < targetMs || frames.length < 2) {
      const iterStart = Date.now();
      const frame = await this.fetchSnapshotJpeg(streamUrl);
      frames.push(frame);

      if (Date.now() - startMs >= targetMs && frames.length >= 2) {
        break;
      }
      const waitMs = Math.max(150, 600 - (Date.now() - iterStart));
      await sleep(waitMs);
    }

    const elapsedSeconds = Math.max(1, (Date.now() - startMs) / 1000);
    const fps = Math.max(0.5, Math.min(10, frames.length / elapsedSeconds));
    return {
      buffer: Buffer.concat(frames),
      fps,
    };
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
    const jpegBuffer = this.isSnapshotMode(camera)
      ? await this.fetchSnapshotJpeg(camera.streamUrl)
      : (await this.collectMjpegFrames(camera.streamUrl, 1, true)).buffer;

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
    const { buffer, fps } = this.isSnapshotMode(camera)
      ? await this.collectPolledSnapshots(camera.streamUrl, durationSeconds)
      : await this.collectMjpegFrames(camera.streamUrl, durationSeconds, false);

    return captureBufferedClip({
      inputBuffer: buffer,
      inputExtension: "mjpg",
      inputFormat: "mjpeg",
      inputArgs: ["-framerate", fps.toFixed(2)],
      durationSeconds,
      width: options.width,
    });
  }
}
