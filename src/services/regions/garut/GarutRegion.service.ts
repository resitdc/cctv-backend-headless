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
  GARUT_API_HEADERS,
  GARUT_API_URL,
  GARUT_REGION_CODE,
  GARUT_REGION_NAME,
  GARUT_SOURCE_PAGE_URL,
  GARUT_STREAM_HEADERS,
} from "./garut.constants";
import { mapGarutCameras } from "./garut.helpers";
import { GarutCctvItem } from "./garut.types";

export class GarutRegionService implements IRegionProvider {
  readonly regionCode = GARUT_REGION_CODE;
  readonly regionName = GARUT_REGION_NAME;
  readonly sourceUrl = GARUT_SOURCE_PAGE_URL;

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
          const response = await axios.get<GarutCctvItem[]>(GARUT_API_URL, {
            headers: GARUT_API_HEADERS,
            timeout: getSettings().upstream.requestTimeoutMs,
          });

          if (!Array.isArray(response.data)) {
            throw new BadGatewayError(
              "Unexpected response format from Kabupaten Garut CCTV API"
            );
          }

          const cameras = mapGarutCameras(response.data);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras returned by Kabupaten Garut CCTV API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Garut CCTV list: ${error?.message || "Unknown error"}`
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
      headers: GARUT_STREAM_HEADERS,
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
      headers: GARUT_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
