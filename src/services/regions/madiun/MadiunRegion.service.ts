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
  MADIUN_API_HEADERS,
  MADIUN_LOCATIONS_API_URL,
  MADIUN_REGION_CODE,
  MADIUN_REGION_NAME,
  MADIUN_SOURCE_PAGE_URL,
} from "./madiun.constants";
import {
  collectWebSocketJsmpegBuffer,
  mapMadiunLocationsToCameras,
} from "./madiun.helpers";
import { MadiunRawLocation } from "./madiun.types";

const LOCATION_CONCURRENCY = 3;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export class MadiunRegionService implements IRegionProvider {
  readonly regionCode = MADIUN_REGION_CODE;
  readonly regionName = MADIUN_REGION_NAME;
  readonly sourceUrl = MADIUN_SOURCE_PAGE_URL;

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
          const timeout = getSettings().upstream.requestTimeoutMs;
          const locRes = await axios.get<
            MadiunRawLocation[] | { data?: MadiunRawLocation[] }
          >(MADIUN_LOCATIONS_API_URL, {
            headers: MADIUN_API_HEADERS,
            timeout,
          });

          const baseLocations = Array.isArray(locRes.data)
            ? locRes.data
            : Array.isArray(locRes.data?.data)
              ? locRes.data.data
              : [];
          if (baseLocations.length === 0) {
            throw new BadGatewayError(
              "No CCTV locations returned by Kota Madiun API"
            );
          }

          // Fetch each location's camera list gently to respect Laravel's 60 req/min rate limit.
          const detailedLocations: MadiunRawLocation[] = [];
          for (let i = 0; i < baseLocations.length; i += LOCATION_CONCURRENCY) {
            const batch = baseLocations.slice(i, i + LOCATION_CONCURRENCY);
            const settled = await Promise.all(
              batch.map(async (loc) => {
                for (let attempt = 0; attempt < 2; attempt++) {
                  try {
                    const res = await axios.get<
                      MadiunRawLocation | { data?: MadiunRawLocation }
                    >(
                      `${MADIUN_LOCATIONS_API_URL}/${encodeURIComponent(String(loc.id))}`,
                      {
                        headers: MADIUN_API_HEADERS,
                        timeout,
                        validateStatus: () => true,
                      }
                    );
                    if (res.status === 429 && attempt === 0) {
                      const retryAfterSec = Math.min(
                        5,
                        Math.max(1, Number(res.headers["retry-after"]) || 2)
                      );
                      await sleep(retryAfterSec * 1000);
                      continue;
                    }
                    if (res.status !== 200 || !res.data) return null;
                    const payload =
                      "data" in res.data && res.data.data
                        ? res.data.data
                        : (res.data as MadiunRawLocation);
                    return payload;
                  } catch {
                    return null;
                  }
                }
                return null;
              })
            );
            for (const item of settled) {
              if (item) detailedLocations.push(item);
            }
            if (i + LOCATION_CONCURRENCY < baseLocations.length) {
              await sleep(150);
            }
          }

          const cameras = mapMadiunLocationsToCameras(detailedLocations);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on Kota Madiun API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kota Madiun CCTV list: ${error?.message || "Unknown error"}`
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

    const timeoutMs = getSettings().capture.timeoutMs;
    const tsBuffer = await collectWebSocketJsmpegBuffer({
      wsUrl: camera.streamUrl,
      firstFrameTimeoutMs: Math.min(9000, Math.floor(timeoutMs * 0.5)),
      collectDurationMs: 2600,
      minCollectMs: 1100,
      stopWhenBytesAtLeast: 220 * 1024,
    });

    return captureBufferedScreenshot({
      inputBuffer: tsBuffer,
      inputExtension: "ts",
      inputFormat: "mpegts",
      format: options.format,
      width: options.width,
      timeoutMs,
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
    const timeoutMs = getSettings().capture.timeoutMs;
    const collectDurationMs = Math.min(
      Math.max(2500, timeoutMs - 5000),
      Math.ceil((durationSeconds + 1.6) * 1000)
    );

    const tsBuffer = await collectWebSocketJsmpegBuffer({
      wsUrl: camera.streamUrl,
      firstFrameTimeoutMs: Math.min(9000, Math.floor(timeoutMs * 0.45)),
      collectDurationMs,
    });

    return captureBufferedClip({
      inputBuffer: tsBuffer,
      inputExtension: "ts",
      inputFormat: "mpegts",
      durationSeconds,
      width: options.width,
      timeoutMs,
    });
  }
}
