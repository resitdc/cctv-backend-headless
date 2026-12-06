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
  BBWS_SUM8_API_HEADERS,
  BBWS_SUM8_API_URL,
  BBWS_SUM8_REGION_CODE,
  BBWS_SUM8_REGION_NAME,
  BBWS_SUM8_SOURCE_PAGE_URL,
  BBWS_SUM8_STREAM_HEADERS,
} from "./bbwsSumatera8.constants";
import {
  extractBbwsSum8Stations,
  mapBbwsSum8Cameras,
} from "./bbwsSumatera8.helpers";
import { BbwsSum8BalaiBucket } from "./bbwsSumatera8.types";

export class BbwsSumatera8RegionService implements IRegionProvider {
  readonly regionCode = BBWS_SUM8_REGION_CODE;
  readonly regionName = BBWS_SUM8_REGION_NAME;
  readonly sourceUrl = BBWS_SUM8_SOURCE_PAGE_URL;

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
            BbwsSum8BalaiBucket[] | BbwsSum8BalaiBucket
          >(BBWS_SUM8_API_URL, {
            headers: BBWS_SUM8_API_HEADERS,
            timeout: getSettings().upstream.requestTimeoutMs,
          });

          const stations = extractBbwsSum8Stations(response.data);
          const cameras = mapBbwsSum8Cameras(stations);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on BBWS Sumatera VIII API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch BBWS Sumatera VIII CCTV list: ${error?.message || "Unknown error"}`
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
      headers: BBWS_SUM8_STREAM_HEADERS,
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
      headers: BBWS_SUM8_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
