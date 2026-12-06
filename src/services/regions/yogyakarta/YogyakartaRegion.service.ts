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
  YOGYAKARTA_API_HEADERS,
  YOGYAKARTA_API_URL,
  YOGYAKARTA_REGION_CODE,
  YOGYAKARTA_REGION_NAME,
  YOGYAKARTA_SOURCE_PAGE_URL,
  YOGYAKARTA_STREAM_HEADERS,
} from "./yogyakarta.constants";
import { mapYogyakartaCameras } from "./yogyakarta.helpers";
import { YogyakartaCctvItem } from "./yogyakarta.types";

export class YogyakartaRegionService implements IRegionProvider {
  readonly regionCode = YOGYAKARTA_REGION_CODE;
  readonly regionName = YOGYAKARTA_REGION_NAME;
  readonly sourceUrl = YOGYAKARTA_SOURCE_PAGE_URL;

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
          const response = await axios.get<string>(YOGYAKARTA_API_URL, {
            headers: YOGYAKARTA_API_HEADERS,
            responseType: "text",
            timeout: getSettings().upstream.requestTimeoutMs,
          });

          const rawText = String(response.data ?? "").trim();
          const parsed = JSON.parse(rawText) as YogyakartaCctvItem[];
          const cameras = Array.isArray(parsed)
            ? mapYogyakartaCameras(parsed)
            : [];

          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on Kota Yogyakarta API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kota Yogyakarta CCTV list: ${error?.message || "Unknown error"}`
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
      headers: YOGYAKARTA_STREAM_HEADERS,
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
      headers: YOGYAKARTA_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
