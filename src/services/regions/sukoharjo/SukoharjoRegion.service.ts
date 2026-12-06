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
  SUKOHARJO_API_HEADERS,
  SUKOHARJO_DEFAULT_ZM_STREAM_BASE,
  SUKOHARJO_PAGE_HEADERS,
  SUKOHARJO_REGION_CODE,
  SUKOHARJO_REGION_NAME,
  SUKOHARJO_SOURCE_PAGE_URL,
  SUKOHARJO_STREAM_HEADERS,
  SUKOHARJO_TOKEN_URL,
} from "./sukoharjo.constants";
import {
  buildSukoharjoMjpegUrl,
  buildSukoharjoSingleJpegUrl,
  extractJwtExpiryMs,
  parseSukoharjoDataFromHtml,
} from "./sukoharjo.helpers";
import { SukoharjoStreamTokenResponse } from "./sukoharjo.types";

const SUKOHARJO_HTTPS_AGENT = new https.Agent({ rejectUnauthorized: false });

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

export class SukoharjoRegionService implements IRegionProvider {
  readonly regionCode = SUKOHARJO_REGION_CODE;
  readonly regionName = SUKOHARJO_REGION_NAME;
  readonly sourceUrl = SUKOHARJO_SOURCE_PAGE_URL;

  private zmToken = "";
  private zmTokenExpiresAtMs = 0;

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
          const response = await axios.get<string>(SUKOHARJO_SOURCE_PAGE_URL, {
            headers: SUKOHARJO_PAGE_HEADERS,
            responseType: "text",
            httpsAgent: SUKOHARJO_HTTPS_AGENT,
            timeout: getSettings().upstream.requestTimeoutMs,
          });

          const { cameras } = parseSukoharjoDataFromHtml(
            String(response.data ?? "")
          );
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on Kabupaten Sukoharjo CCTV page"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Sukoharjo CCTV list: ${error?.message || "Unknown error"}`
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

  private async ensureStreamToken(forceRefresh = false): Promise<string> {
    if (
      !forceRefresh &&
      this.zmToken &&
      Date.now() < this.zmTokenExpiresAtMs
    ) {
      return this.zmToken;
    }

    const res = await axios.get<SukoharjoStreamTokenResponse>(
      SUKOHARJO_TOKEN_URL,
      {
        headers: SUKOHARJO_API_HEADERS,
        httpsAgent: SUKOHARJO_HTTPS_AGENT,
        timeout: getSettings().upstream.requestTimeoutMs,
      }
    );

    const token = res.data?.token?.trim();
    if (!token) {
      throw new BadGatewayError(
        "Kabupaten Sukoharjo token endpoint did not return a JWT token"
      );
    }

    this.zmToken = token;
    this.zmTokenExpiresAtMs = extractJwtExpiryMs(token);
    return token;
  }

  private getMonitorMeta(camera: CctvCamera): {
    monitorId: string;
    zmStreamBase: string;
    maxfps: number;
  } {
    const raw = (camera.raw ?? {}) as Record<string, unknown>;
    const monitorId = String(raw.monitorId ?? "").trim();
    if (!monitorId) {
      throw new BadRequestError(
        `Camera ${camera.id} does not have a valid ZoneMinder monitor ID`
      );
    }

    const zmStreamBase =
      String(raw.zmStreamBase ?? "").trim() || SUKOHARJO_DEFAULT_ZM_STREAM_BASE;
    const maxfps = Number(raw.maxfps) || 5;
    return { monitorId, zmStreamBase, maxfps };
  }

  private async fetchSingleJpeg(
    zmStreamBase: string,
    monitorId: string,
    token: string
  ): Promise<Buffer> {
    const singleUrl = buildSukoharjoSingleJpegUrl(
      zmStreamBase,
      monitorId,
      token
    );
    const res = await axios.get<ArrayBuffer>(singleUrl, {
      headers: SUKOHARJO_STREAM_HEADERS,
      responseType: "arraybuffer",
      httpsAgent: SUKOHARJO_HTTPS_AGENT,
      timeout: getSettings().capture.timeoutMs,
      validateStatus: () => true,
    });

    if (res.status !== 200) {
      throw new BadGatewayError(
        `Sukoharjo ZoneMinder snapshot returned HTTP ${res.status}`
      );
    }

    const buffer = Buffer.from(res.data);
    if (buffer.length <= 2 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
      throw new BadGatewayError(
        "Sukoharjo ZoneMinder snapshot did not return valid JPEG"
      );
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
      headers: SUKOHARJO_STREAM_HEADERS,
      responseType: "stream",
      httpsAgent: SUKOHARJO_HTTPS_AGENT,
      signal: controller.signal,
      timeout: Math.min(10000, timeoutMs),
      validateStatus: () => true,
    });

    if (res.status !== 200) {
      controller.abort();
      throw new BadGatewayError(
        `Sukoharjo ZoneMinder MJPEG stream returned HTTP ${res.status}`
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
            "Sukoharjo ZoneMinder MJPEG stream produced no data before timeout"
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
            `Sukoharjo ZoneMinder MJPEG stream error: ${err?.message || "Unknown error"}`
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
        "Sukoharjo ZoneMinder MJPEG stream returned no complete JPEG frames"
      );
    }

    const fps = Math.max(1, Math.min(30, frames.length / elapsedSeconds));
    return {
      buffer: Buffer.concat(frames),
      fps,
    };
  }

  private async withTokenRetry<T>(
    fn: (token: string) => Promise<T>
  ): Promise<T> {
    const token = await this.ensureStreamToken(false);
    try {
      return await fn(token);
    } catch {
      const freshToken = await this.ensureStreamToken(true);
      return fn(freshToken);
    }
  }

  async captureScreenshot(
    camera: CctvCamera,
    options: ScreenshotOptions = {}
  ): Promise<MediaCaptureOutput> {
    const { monitorId, zmStreamBase } = this.getMonitorMeta(camera);
    const format =
      options.format || getSettings().capture.defaultScreenshotFormat;

    return this.withTokenRetry(async (token) => {
      const jpegBuffer = await this.fetchSingleJpeg(
        zmStreamBase,
        monitorId,
        token
      );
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
    const { monitorId, zmStreamBase, maxfps } = this.getMonitorMeta(camera);
    const durationSeconds =
      options.durationSeconds ?? getSettings().capture.defaultClipDurationSeconds;

    return this.withTokenRetry(async (token) => {
      const streamUrl = buildSukoharjoMjpegUrl(
        zmStreamBase,
        monitorId,
        token,
        maxfps
      );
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
