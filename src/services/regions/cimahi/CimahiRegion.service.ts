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
  CIMAHI_API_HEADERS,
  CIMAHI_API_URL,
  CIMAHI_REGION_CODE,
  CIMAHI_REGION_NAME,
  CIMAHI_SOURCE_PAGE_URL,
  CIMAHI_STREAM_HEADERS,
} from "./cimahi.constants";
import { mapCimahiCamera } from "./cimahi.helpers";
import { CimahiChannelItem } from "./cimahi.types";

export class CimahiRegionService implements IRegionProvider {
  readonly regionCode = CIMAHI_REGION_CODE;
  readonly regionName = CIMAHI_REGION_NAME;
  readonly sourceUrl = CIMAHI_SOURCE_PAGE_URL;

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
          const response = await axios.get<CimahiChannelItem[]>(
            CIMAHI_API_URL,
            {
              headers: CIMAHI_API_HEADERS,
              timeout: getSettings().upstream.requestTimeoutMs,
            }
          );

          if (!Array.isArray(response.data)) {
            throw new BadGatewayError(
              "Unexpected response format from Kota Cimahi CCTV API"
            );
          }

          return response.data
            .filter(
              (item) =>
                item &&
                item.channel !== undefined &&
                item.channel !== null &&
                item.is_active !== 0
            )
            .map(mapCimahiCamera);
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kota Cimahi CCTV list: ${error?.message || "Unknown error"}`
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
      headers: CIMAHI_STREAM_HEADERS,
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
      headers: CIMAHI_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
