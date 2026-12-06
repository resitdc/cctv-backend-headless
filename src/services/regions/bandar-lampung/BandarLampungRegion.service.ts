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
  BANDAR_LAMPUNG_API_HEADERS,
  BANDAR_LAMPUNG_API_URL,
  BANDAR_LAMPUNG_REGION_CODE,
  BANDAR_LAMPUNG_REGION_NAME,
  BANDAR_LAMPUNG_SOURCE_PAGE_URL,
  BANDAR_LAMPUNG_STREAM_HEADERS,
} from "./bandar-lampung.constants";
import { mapBandarLampungCameras } from "./bandar-lampung.helpers";
import { BandarLampungRawCamera } from "./bandar-lampung.types";

export class BandarLampungRegionService implements IRegionProvider {
  readonly regionCode = BANDAR_LAMPUNG_REGION_CODE;
  readonly regionName = BANDAR_LAMPUNG_REGION_NAME;
  readonly sourceUrl = BANDAR_LAMPUNG_SOURCE_PAGE_URL;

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
            BandarLampungRawCamera[] | { data?: BandarLampungRawCamera[] }
          >(BANDAR_LAMPUNG_API_URL, {
            headers: BANDAR_LAMPUNG_API_HEADERS,
            timeout: getSettings().upstream.requestTimeoutMs,
          });

          const rawList = Array.isArray(response.data)
            ? response.data
            : Array.isArray(response.data?.data)
              ? response.data.data
              : [];
          const cameras = mapBandarLampungCameras(rawList);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on Kota Bandar Lampung (Seribu Wajah) API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kota Bandar Lampung CCTV list: ${error?.message || "Unknown error"}`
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
      headers: BANDAR_LAMPUNG_STREAM_HEADERS,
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
      headers: BANDAR_LAMPUNG_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
