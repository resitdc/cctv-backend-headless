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
  captureStreamClip,
  captureStreamScreenshot,
} from "@utils/mediaCapture";
import { IRegionProvider } from "../base/RegionProvider.interface";
import {
  SEMARANG_DEFAULT_CATEGORY_IDS,
  SEMARANG_PAGE_HEADERS,
  SEMARANG_REGION_CODE,
  SEMARANG_REGION_NAME,
  SEMARANG_SOURCE_PAGE_URL,
  SEMARANG_STREAM_HEADERS,
} from "./semarang.constants";
import {
  extractSemarangCategoryIds,
  parseSemarangCamerasFromHtml,
} from "./semarang.helpers";

export class SemarangRegionService implements IRegionProvider {
  readonly regionCode = SEMARANG_REGION_CODE;
  readonly regionName = SEMARANG_REGION_NAME;
  readonly sourceUrl = SEMARANG_SOURCE_PAGE_URL;

  getRegionInfo(): RegionInfo {
    return {
      code: this.regionCode,
      name: this.regionName,
      sourceUrl: this.sourceUrl,
    };
  }

  private async fetchCategoryHtml(categoryId?: string): Promise<string> {
    const url = categoryId
      ? `${SEMARANG_SOURCE_PAGE_URL}?cctv_category_id=${encodeURIComponent(categoryId)}`
      : SEMARANG_SOURCE_PAGE_URL;

    const response = await axios.get<string>(url, {
      headers: SEMARANG_PAGE_HEADERS,
      responseType: "text",
      timeout: Math.max(20000, getSettings().upstream.requestTimeoutMs),
    });

    return String(response.data ?? "");
  }

  async listCameras(forceRefresh = false): Promise<CctvCamera[]> {
    return cctvListCache.getOrLoad(
      this.regionCode,
      forceRefresh,
      async () => {
        try {
          const rootHtml = await this.fetchCategoryHtml();
          const discoveredIds = extractSemarangCategoryIds(rootHtml);
          const categoryIds = Array.from(
            new Set([...SEMARANG_DEFAULT_CATEGORY_IDS, ...discoveredIds])
          );

          const uniqueById = new Map<string, CctvCamera>();
          for (const cam of parseSemarangCamerasFromHtml(rootHtml)) {
            uniqueById.set(cam.id, cam);
          }

          const categoryResults = await Promise.allSettled(
            categoryIds.map((catId) => this.fetchCategoryHtml(catId))
          );

          for (const result of categoryResults) {
            if (result.status !== "fulfilled") continue;
            for (const cam of parseSemarangCamerasFromHtml(result.value)) {
              if (!uniqueById.has(cam.id)) {
                uniqueById.set(cam.id, cam);
              }
            }
          }

          const cameras = Array.from(uniqueById.values());
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on Kota Semarang PANTAUSEMAR portal"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kota Semarang CCTV list: ${error?.message || "Unknown error"}`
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
      headers: SEMARANG_STREAM_HEADERS,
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
      headers: SEMARANG_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
