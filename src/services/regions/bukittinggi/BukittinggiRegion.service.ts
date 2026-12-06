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
  BUKITTINGGI_API_HEADERS,
  BUKITTINGGI_API_URL,
  BUKITTINGGI_REGION_CODE,
  BUKITTINGGI_REGION_NAME,
  BUKITTINGGI_SOURCE_PAGE_URL,
  BUKITTINGGI_STREAM_HEADERS,
} from "./bukittinggi.constants";
import { mapBukittinggiCameras } from "./bukittinggi.helpers";
import { BukittinggiRawLocation } from "./bukittinggi.types";

export class BukittinggiRegionService implements IRegionProvider {
  readonly regionCode = BUKITTINGGI_REGION_CODE;
  readonly regionName = BUKITTINGGI_REGION_NAME;
  readonly sourceUrl = BUKITTINGGI_SOURCE_PAGE_URL;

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
          const response = await axios.get<BukittinggiRawLocation[]>(
            BUKITTINGGI_API_URL,
            {
              headers: BUKITTINGGI_API_HEADERS,
              timeout: getSettings().upstream.requestTimeoutMs,
            }
          );

          const locations = Array.isArray(response.data) ? response.data : [];
          const cameras = mapBukittinggiCameras(locations);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on Kota Bukittinggi API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kota Bukittinggi CCTV list: ${error?.message || "Unknown error"}`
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
      headers: BUKITTINGGI_STREAM_HEADERS,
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
      headers: BUKITTINGGI_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
