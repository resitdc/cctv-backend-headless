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
  BANDUNG_BARAT_API_HEADERS,
  BANDUNG_BARAT_API_URL,
  BANDUNG_BARAT_REGION_CODE,
  BANDUNG_BARAT_REGION_NAME,
  BANDUNG_BARAT_SOURCE_PAGE_URL,
  BANDUNG_BARAT_STREAM_HEADERS,
} from "./bandungBarat.constants";
import { mapBandungBaratCamera } from "./bandungBarat.helpers";
import { AtcsBandungBaratApiResponse } from "./bandungBarat.types";

export class BandungBaratRegionService implements IRegionProvider {
  readonly regionCode = BANDUNG_BARAT_REGION_CODE;
  readonly regionName = BANDUNG_BARAT_REGION_NAME;
  readonly sourceUrl = BANDUNG_BARAT_SOURCE_PAGE_URL;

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
          const response = await axios.get<AtcsBandungBaratApiResponse>(
            BANDUNG_BARAT_API_URL,
            {
              headers: BANDUNG_BARAT_API_HEADERS,
              timeout: getSettings().upstream.requestTimeoutMs,
            }
          );

          if (
            !response.data ||
            response.data.status !== "success" ||
            !Array.isArray(response.data.data)
          ) {
            throw new BadGatewayError(
              "Unexpected response format from ATCS Bandung Barat API"
            );
          }

          return response.data.data
            .map((item, index) => mapBandungBaratCamera(item, index))
            .filter((camera) => Boolean(camera.id && camera.streamUrl));
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Bandung Barat CCTV list: ${error?.message || "Unknown error"}`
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
      headers: BANDUNG_BARAT_STREAM_HEADERS,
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
      headers: BANDUNG_BARAT_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
