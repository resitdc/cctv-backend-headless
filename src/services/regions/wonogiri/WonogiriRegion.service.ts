import https from "https";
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
  captureStreamClip,
  captureStreamScreenshot,
} from "@utils/mediaCapture";
import { IRegionProvider } from "../base/RegionProvider.interface";
import {
  WONOGIRI_PAGE_HEADERS,
  WONOGIRI_REGION_CODE,
  WONOGIRI_REGION_NAME,
  WONOGIRI_SOURCE_PAGE_URL,
  WONOGIRI_STREAM_HEADERS,
} from "./wonogiri.constants";
import { parseWonogiriCamerasFromHtml } from "./wonogiri.helpers";

// smartcity.wonogirikab.go.id serves an incomplete TLS chain and bare-LF HTTP/1.1 header.
const fetchWonogiriPageHtml = (timeoutMs: number): Promise<string> => {
  return new Promise((resolve, reject) => {
    const req = https.get(
      WONOGIRI_SOURCE_PAGE_URL,
      {
        headers: WONOGIRI_PAGE_HEADERS,
        insecureHTTPParser: true,
        rejectUnauthorized: false,
        timeout: timeoutMs,
      },
      (res) => {
        if ((res.statusCode ?? 0) < 200 || (res.statusCode ?? 0) >= 300) {
          res.resume();
          reject(
            new BadGatewayError(
              `Kabupaten Wonogiri Smart City page returned HTTP ${res.statusCode}`
            )
          );
          return;
        }
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
        res.on("error", reject);
      }
    );

    req.on("timeout", () => {
      req.destroy(new Error(`Request timed out after ${timeoutMs}ms`));
    });
    req.on("error", reject);
  });
};

export class WonogiriRegionService implements IRegionProvider {
  readonly regionCode = WONOGIRI_REGION_CODE;
  readonly regionName = WONOGIRI_REGION_NAME;
  readonly sourceUrl = WONOGIRI_SOURCE_PAGE_URL;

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
          const html = await fetchWonogiriPageHtml(
            getSettings().upstream.requestTimeoutMs
          );
          const cameras = parseWonogiriCamerasFromHtml(html);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on Kabupaten Wonogiri Smart City page"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Wonogiri CCTV list: ${error?.message || "Unknown error"}`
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

  async captureScreenshot(
    camera: CctvCamera,
    options: ScreenshotOptions = {}
  ): Promise<MediaCaptureOutput> {
    if (!camera.streamUrl) {
      throw new BadRequestError(
        `Camera ${camera.id} does not have a valid stream URL`
      );
    }

    return captureStreamScreenshot({
      streamUrl: camera.streamUrl,
      headers: WONOGIRI_STREAM_HEADERS,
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

    return captureStreamClip({
      streamUrl: camera.streamUrl,
      headers: WONOGIRI_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
