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
  GROBOGAN_API_URL,
  GROBOGAN_BASE_HEADERS,
  GROBOGAN_CONFIG_URL,
  GROBOGAN_DEFAULT_API_KEY,
  GROBOGAN_REGION_CODE,
  GROBOGAN_REGION_NAME,
  GROBOGAN_SOURCE_PAGE_URL,
  GROBOGAN_STREAM_HEADERS,
} from "./grobogan.constants";
import {
  extractGroboganExpiryMs,
  mapGroboganCameras,
} from "./grobogan.helpers";
import {
  GroboganApiResponse,
  GroboganCameraItem,
  GroboganConfigResponse,
} from "./grobogan.types";

interface CachedGroboganStream {
  streamUrl: string;
  expiresAtMs: number;
}

export class GroboganRegionService implements IRegionProvider {
  readonly regionCode = GROBOGAN_REGION_CODE;
  readonly regionName = GROBOGAN_REGION_NAME;
  readonly sourceUrl = GROBOGAN_SOURCE_PAGE_URL;

  private apiKey = GROBOGAN_DEFAULT_API_KEY;
  private readonly streamCache = new Map<string, CachedGroboganStream>();

  getRegionInfo(): RegionInfo {
    return {
      code: this.regionCode,
      name: this.regionName,
      sourceUrl: this.sourceUrl,
    };
  }

  private async refreshApiKey(): Promise<string> {
    try {
      const res = await axios.get<GroboganConfigResponse>(GROBOGAN_CONFIG_URL, {
        headers: GROBOGAN_BASE_HEADERS,
        timeout: getSettings().upstream.requestTimeoutMs,
      });
      const fetched = res.data?.apiKey?.trim();
      if (fetched) {
        this.apiKey = fetched;
      }
    } catch {
      // Keep existing/default public apiKey
    }
    return this.apiKey;
  }

  private async fetchRawCatalogItems(
    retryOnAuthError = true
  ): Promise<GroboganCameraItem[]> {
    const res = await axios.get<GroboganApiResponse>(GROBOGAN_API_URL, {
      headers: {
        ...GROBOGAN_BASE_HEADERS,
        Authorization: `Bearer ${this.apiKey}`,
      },
      timeout: getSettings().upstream.requestTimeoutMs,
      validateStatus: () => true,
    });

    if ((res.status === 401 || res.status === 403) && retryOnAuthError) {
      await this.refreshApiKey();
      return this.fetchRawCatalogItems(false);
    }

    if (res.status !== 200) {
      throw new BadGatewayError(
        `Kabupaten Grobogan API returned HTTP ${res.status}`
      );
    }

    const items = Array.isArray(res.data?.data) ? res.data.data : [];
    for (const item of items) {
      const id = String(item.id ?? "").trim();
      const source = String(item.videoSource ?? "").trim();
      if (!id || !source || !/^https?:\/\//i.test(source)) continue;
      this.streamCache.set(id, {
        streamUrl: source,
        expiresAtMs: extractGroboganExpiryMs(source),
      });
    }

    return items;
  }

  async listCameras(forceRefresh = false): Promise<CctvCamera[]> {
    return cctvListCache.getOrLoad(
      this.regionCode,
      forceRefresh,
      async () => {
        try {
          const items = await this.fetchRawCatalogItems(true);
          const cameras = mapGroboganCameras(items);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on Kabupaten Grobogan Dishub API"
            );
          }
          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Grobogan CCTV list: ${error?.message || "Unknown error"}`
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
    camera: CctvCamera,
    forceRefresh = false
  ): Promise<string> {
    if (!forceRefresh) {
      const cached = this.streamCache.get(camera.id);
      if (cached && Date.now() < cached.expiresAtMs) {
        return cached.streamUrl;
      }
    }

    await this.fetchRawCatalogItems(true);
    const fresh = this.streamCache.get(camera.id);
    if (!fresh) {
      throw new BadGatewayError(
        `Unable to resolve live stream URL for Kabupaten Grobogan camera '${camera.id}'`
      );
    }

    return fresh.streamUrl;
  }

  private async withStreamRefreshRetry<T>(
    camera: CctvCamera,
    fn: (streamUrl: string) => Promise<T>
  ): Promise<T> {
    const url = await this.resolveStreamUrl(camera, false);
    try {
      return await fn(url);
    } catch {
      this.streamCache.delete(camera.id);
      const freshUrl = await this.resolveStreamUrl(camera, true);
      return fn(freshUrl);
    }
  }

  async captureScreenshot(
    camera: CctvCamera,
    options: ScreenshotOptions = {}
  ): Promise<MediaCaptureOutput> {
    return this.withStreamRefreshRetry(camera, (streamUrl) =>
      captureStreamScreenshot({
        streamUrl,
        headers: GROBOGAN_STREAM_HEADERS,
        format: options.format,
        width: options.width,
      })
    );
  }

  async captureClip(
    camera: CctvCamera,
    options: ClipOptions = {}
  ): Promise<MediaCaptureOutput> {
    return this.withStreamRefreshRetry(camera, (streamUrl) =>
      captureStreamClip({
        streamUrl,
        headers: GROBOGAN_STREAM_HEADERS,
        durationSeconds: options.durationSeconds,
        width: options.width,
      })
    );
  }
}
