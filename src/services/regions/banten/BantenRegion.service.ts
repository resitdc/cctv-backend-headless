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
  captureAxiosHlsClip,
  captureAxiosHlsScreenshot,
} from "@utils/mediaCapture";
import { IRegionProvider } from "../base/RegionProvider.interface";
import {
  BANTEN_API_HEADERS,
  BANTEN_API_URL,
  BANTEN_REGION_CODE,
  BANTEN_REGION_NAME,
  BANTEN_SOURCE_PAGE_URL,
  BANTEN_STREAM_HEADERS,
} from "./banten.constants";
import { mapBantenCameras } from "./banten.helpers";
import { BantenRawCameraItem } from "./banten.types";

export class BantenRegionService implements IRegionProvider {
  readonly regionCode = BANTEN_REGION_CODE;
  readonly regionName = BANTEN_REGION_NAME;
  readonly sourceUrl = BANTEN_SOURCE_PAGE_URL;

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
          const response = await axios.get<BantenRawCameraItem[]>(
            BANTEN_API_URL,
            {
              headers: BANTEN_API_HEADERS,
              timeout: getSettings().upstream.requestTimeoutMs,
            }
          );

          const items = Array.isArray(response.data) ? response.data : [];
          const cameras = mapBantenCameras(items);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on Provinsi Banten API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Provinsi Banten CCTV list: ${error?.message || "Unknown error"}`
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

    return captureAxiosHlsScreenshot({
      streamUrl: camera.streamUrl,
      headers: BANTEN_STREAM_HEADERS,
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

    return captureAxiosHlsClip({
      streamUrl: camera.streamUrl,
      headers: BANTEN_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
