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
  captureAxiosFmp4HlsClip,
  captureAxiosFmp4HlsScreenshot,
} from "@utils/mediaCapture";
import { IRegionProvider } from "../base/RegionProvider.interface";
import {
  PEKALONGAN_KAB_API_HEADERS,
  PEKALONGAN_KAB_API_URL,
  PEKALONGAN_KAB_REGION_CODE,
  PEKALONGAN_KAB_REGION_NAME,
  PEKALONGAN_KAB_SOURCE_PAGE_URL,
  PEKALONGAN_KAB_STREAM_HEADERS,
} from "./pekalonganKab.constants";
import { mapPekalonganKabCameras } from "./pekalonganKab.helpers";
import { PekalonganKabCameraItem } from "./pekalonganKab.types";

export class PekalonganKabRegionService implements IRegionProvider {
  readonly regionCode = PEKALONGAN_KAB_REGION_CODE;
  readonly regionName = PEKALONGAN_KAB_REGION_NAME;
  readonly sourceUrl = PEKALONGAN_KAB_SOURCE_PAGE_URL;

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
          const response = await axios.get<
            PekalonganKabCameraItem[] | { data?: PekalonganKabCameraItem[] }
          >(PEKALONGAN_KAB_API_URL, {
            headers: PEKALONGAN_KAB_API_HEADERS,
            timeout: getSettings().upstream.requestTimeoutMs,
          });

          const rawItems = Array.isArray(response.data)
            ? response.data
            : Array.isArray(response.data?.data)
              ? response.data.data
              : [];

          const cameras = mapPekalonganKabCameras(rawItems);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No active CCTV cameras found on Kabupaten Pekalongan API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Pekalongan CCTV list: ${error?.message || "Unknown error"}`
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

    return captureAxiosFmp4HlsScreenshot({
      streamUrl: camera.streamUrl,
      headers: PEKALONGAN_KAB_STREAM_HEADERS,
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

    return captureAxiosFmp4HlsClip({
      streamUrl: camera.streamUrl,
      headers: PEKALONGAN_KAB_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
