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
import { BadGatewayError } from "@utils/errors";
import {
  captureStreamClip,
  captureStreamScreenshot,
} from "@utils/mediaCapture";
import { IRegionProvider } from "../base/RegionProvider.interface";
import {
  TUBAN_API_HEADERS,
  TUBAN_GEOMETRIES_API_URL,
  TUBAN_REGION_CODE,
  TUBAN_REGION_NAME,
  TUBAN_SOURCE_PAGE_URL,
  TUBAN_STREAM_HEADERS,
  TUBAN_STREAM_TOKEN_BASE_URL,
} from "./tuban.constants";
import { mapTubanCameras, toAbsoluteTubanUrl } from "./tuban.helpers";
import {
  TubanGeometriesResponse,
  TubanStreamTokenResponse,
} from "./tuban.types";

interface CachedTubanStream {
  streamUrl: string;
  expiresAtMs: number;
}

export class TubanRegionService implements IRegionProvider {
  readonly regionCode = TUBAN_REGION_CODE;
  readonly regionName = TUBAN_REGION_NAME;
  readonly sourceUrl = TUBAN_SOURCE_PAGE_URL;

  private readonly streamCache = new Map<string, CachedTubanStream>();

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
          const response = await axios.get<TubanGeometriesResponse>(
            TUBAN_GEOMETRIES_API_URL,
            {
              headers: TUBAN_API_HEADERS,
              timeout: getSettings().upstream.requestTimeoutMs,
            }
          );

          const features = response.data?.features;
          if (!Array.isArray(features)) {
            throw new BadGatewayError(
              "Unexpected response format from Kabupaten Tuban CCTV API"
            );
          }

          const cameras = mapTubanCameras(features);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras returned by Kabupaten Tuban CCTV API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Tuban CCTV list: ${error?.message || "Unknown error"}`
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

  private async resolveStreamUrl(
    cameraId: string,
    forceRefresh = false
  ): Promise<string> {
    if (!forceRefresh) {
      const cached = this.streamCache.get(cameraId);
      if (cached && Date.now() < cached.expiresAtMs) {
        return cached.streamUrl;
      }
    }

    const response = await axios.get<TubanStreamTokenResponse>(
      `${TUBAN_STREAM_TOKEN_BASE_URL}/${encodeURIComponent(cameraId)}`,
      {
        headers: TUBAN_API_HEADERS,
        timeout: getSettings().upstream.requestTimeoutMs,
      }
    );

    const relativeOrAbsolute = response.data?.stream_url?.trim();
    if (!relativeOrAbsolute) {
      throw new BadGatewayError(
        `Failed to resolve Kabupaten Tuban stream token for camera '${cameraId}'`
      );
    }

    const streamUrl = toAbsoluteTubanUrl(relativeOrAbsolute);
    const ttlSeconds = Math.max(
      30,
      (Number(response.data?.expires_in) || 300) - 30
    );

    this.streamCache.set(cameraId, {
      streamUrl,
      expiresAtMs: Date.now() + ttlSeconds * 1000,
    });
    return streamUrl;
  }

  private async withTokenRetry<T>(
    cameraId: string,
    fn: (streamUrl: string) => Promise<T>
  ): Promise<T> {
    const streamUrl = await this.resolveStreamUrl(cameraId, false);
    try {
      return await fn(streamUrl);
    } catch {
      this.streamCache.delete(cameraId);
      const freshUrl = await this.resolveStreamUrl(cameraId, true);
      return fn(freshUrl);
    }
  }

  async captureScreenshot(
    camera: CctvCamera,
    options: ScreenshotOptions = {}
  ): Promise<MediaCaptureOutput> {
    return this.withTokenRetry(camera.id, (streamUrl) =>
      captureStreamScreenshot({
        streamUrl,
        headers: TUBAN_STREAM_HEADERS,
        format: options.format,
        width: options.width,
      })
    );
  }

  async captureClip(
    camera: CctvCamera,
    options: ClipOptions = {}
  ): Promise<MediaCaptureOutput> {
    return this.withTokenRetry(camera.id, (streamUrl) =>
      captureStreamClip({
        streamUrl,
        headers: TUBAN_STREAM_HEADERS,
        durationSeconds: options.durationSeconds,
        width: options.width,
      })
    );
  }
}
