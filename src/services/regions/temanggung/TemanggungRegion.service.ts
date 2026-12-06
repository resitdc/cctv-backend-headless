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
  TEMANGGUNG_API_HEADERS,
  TEMANGGUNG_API_URL,
  TEMANGGUNG_REGION_CODE,
  TEMANGGUNG_REGION_NAME,
  TEMANGGUNG_SOURCE_PAGE_URL,
  TEMANGGUNG_STREAM_HEADERS,
} from "./temanggung.constants";
import {
  extractTemanggungItems,
  mapTemanggungCameras,
} from "./temanggung.helpers";
import {
  TemanggungMapApiResponse,
  TemanggungRawCameraItem,
} from "./temanggung.types";

export class TemanggungRegionService implements IRegionProvider {
  readonly regionCode = TEMANGGUNG_REGION_CODE;
  readonly regionName = TEMANGGUNG_REGION_NAME;
  readonly sourceUrl = TEMANGGUNG_SOURCE_PAGE_URL;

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
            TemanggungMapApiResponse | TemanggungRawCameraItem[]
          >(TEMANGGUNG_API_URL, {
            headers: TEMANGGUNG_API_HEADERS,
            timeout: getSettings().upstream.requestTimeoutMs,
          });

          const items = extractTemanggungItems(response.data);
          const cameras = mapTemanggungCameras(items);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on Kabupaten Temanggung API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Temanggung CCTV list: ${error?.message || "Unknown error"}`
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
      headers: TEMANGGUNG_STREAM_HEADERS,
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
      headers: TEMANGGUNG_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
