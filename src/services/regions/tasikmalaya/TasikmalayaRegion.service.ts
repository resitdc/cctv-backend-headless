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
  TASIKMALAYA_PAGE_HEADERS,
  TASIKMALAYA_REGION_CODE,
  TASIKMALAYA_REGION_NAME,
  TASIKMALAYA_SOURCE_PAGE_URL,
  TASIKMALAYA_STREAM_HEADERS,
} from "./tasikmalaya.constants";
import {
  extractTasikmalayaCamerasFromHtml,
  mapTasikmalayaCamera,
} from "./tasikmalaya.helpers";

export class TasikmalayaRegionService implements IRegionProvider {
  readonly regionCode = TASIKMALAYA_REGION_CODE;
  readonly regionName = TASIKMALAYA_REGION_NAME;
  readonly sourceUrl = TASIKMALAYA_SOURCE_PAGE_URL;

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
          const response = await axios.get<string>(
            TASIKMALAYA_SOURCE_PAGE_URL,
            {
              headers: TASIKMALAYA_PAGE_HEADERS,
              responseType: "text",
              timeout: getSettings().upstream.requestTimeoutMs,
            }
          );

          if (typeof response.data !== "string") {
            throw new BadGatewayError(
              "Unexpected response format from ATCS Kota Tasikmalaya page"
            );
          }

          const rawCameras = extractTasikmalayaCamerasFromHtml(response.data);
          if (rawCameras.length === 0) {
            throw new BadGatewayError(
              "Could not extract CCTV list from ATCS Kota Tasikmalaya HTML"
            );
          }

          return rawCameras
            .map(mapTasikmalayaCamera)
            .filter((camera) => Boolean(camera.id && camera.streamUrl));
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kota Tasikmalaya CCTV list: ${error?.message || "Unknown error"}`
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
      headers: TASIKMALAYA_STREAM_HEADERS,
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
      headers: TASIKMALAYA_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
