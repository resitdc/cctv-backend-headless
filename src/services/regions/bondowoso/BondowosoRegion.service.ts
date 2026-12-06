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
  BONDOWOSO_API_HEADERS,
  BONDOWOSO_API_URL,
  BONDOWOSO_REGION_CODE,
  BONDOWOSO_REGION_NAME,
  BONDOWOSO_SOURCE_PAGE_URL,
  BONDOWOSO_STREAM_HEADERS,
} from "./bondowoso.constants";
import {
  buildBondowosoMjpegUrl,
  buildBondowosoSingleJpegUrl,
  mapBondowosoCameras,
} from "./bondowoso.helpers";
import { BondowosoApiResponse } from "./bondowoso.types";

const BONDOWOSO_HTTPS_AGENT = new https.Agent({ family: 4 });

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

export class BondowosoRegionService implements IRegionProvider {
  readonly regionCode = BONDOWOSO_REGION_CODE;
  readonly regionName = BONDOWOSO_REGION_NAME;
  readonly sourceUrl = BONDOWOSO_SOURCE_PAGE_URL;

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
          const response = await axios.get<BondowosoApiResponse>(
            BONDOWOSO_API_URL,
            {
              headers: BONDOWOSO_API_HEADERS,
              httpsAgent: BONDOWOSO_HTTPS_AGENT,
              timeout: getSettings().upstream.requestTimeoutMs,
            }
          );

          const rawItems = Array.isArray(response.data?.response?.data)
            ? response.data.response.data
            : [];
          const cameras = mapBondowosoCameras(rawItems);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No active CCTV cameras found on Kabupaten Bondowoso Berkah API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Bondowoso CCTV list: ${error?.message || "Unknown error"}`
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

  private getMonitorId(camera: CctvCamera): string {
    const raw = (camera.raw ?? {}) as Record<string, unknown>;
    const monitorId = String(raw.monitorId ?? "").trim();
    if (!monitorId) {
      throw new BadRequestError(
        `Camera ${camera.id} does not have a valid ZoneMinder monitor ID`
      );
    }
    return monitorId;
  }

  private async fetchSingleJpeg(monitorId: string): Promise<Buffer> {
    const res = await axios.get<ArrayBuffer>(
      buildBondowosoSingleJpegUrl(monitorId),
      {
        headers: BONDOWOSO_STREAM_HEADERS,
        httpsAgent: BONDOWOSO_HTTPS_AGENT,
        responseType: "arraybuffer",
        timeout: getSettings().capture.timeoutMs,
        validateStatus: () => true,
      }
    );

    if (res.status !== 200) {
      throw new BadGatewayError(
        `Bondowoso ZoneMinder snapshot returned HTTP ${res.status}`
      );
    }

    const buffer = Buffer.from(res.data);
    if (buffer.length <= 2 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
      throw new BadGatewayError(
        "Bondowoso ZoneMinder snapshot did not return valid JPEG"
      );
    }

    return buffer;
  }

  private async collectMjpegFrames(
    monitorId: string,
    durationSeconds: number
  ): Promise<{ buffer: Buffer; fps: number }> {
    const timeoutMs = getSettings().capture.timeoutMs;
    const collectMs = Math.min(
      Math.max(2000, timeoutMs - 5000),
      Math.ceil((durationSeconds + 0.6) * 1000)
    );

    const controller = new AbortController();
    const res = await axios.get<Readable>(buildBondowosoMjpegUrl(monitorId), {
      headers: BONDOWOSO_STREAM_HEADERS,
      httpsAgent: BONDOWOSO_HTTPS_AGENT,
      responseType: "stream",
      signal: controller.signal,
      timeout: Math.min(10000, timeoutMs),
      validateStatus: () => true,
    });

    if (res.status !== 200) {
      controller.abort();
      throw new BadGatewayError(
        `Bondowoso ZoneMinder MJPEG stream returned HTTP ${res.status}`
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
            "Bondowoso ZoneMinder MJPEG stream produced no data before timeout"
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
            `Bondowoso ZoneMinder MJPEG stream error: ${err?.message || "Unknown error"}`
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
        "Bondowoso ZoneMinder MJPEG stream returned no complete JPEG frames"
      );
    }

    const fps = Math.max(1, Math.min(30, frames.length / elapsedSeconds));
    return {
      buffer: Buffer.concat(frames),
      fps,
    };
  }

  async captureScreenshot(
    camera: CctvCamera,
    options: ScreenshotOptions = {}
  ): Promise<MediaCaptureOutput> {
    const monitorId = this.getMonitorId(camera);
    const format =
      options.format || getSettings().capture.defaultScreenshotFormat;
    const jpegBuffer = await this.fetchSingleJpeg(monitorId);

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
    const monitorId = this.getMonitorId(camera);
    const durationSeconds =
      options.durationSeconds ?? getSettings().capture.defaultClipDurationSeconds;
    const { buffer, fps } = await this.collectMjpegFrames(
      monitorId,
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
  }
}
