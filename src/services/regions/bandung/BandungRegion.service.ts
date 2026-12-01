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
  BANDUNG_API_HEADERS,
  BANDUNG_API_URL,
  BANDUNG_REGION_CODE,
  BANDUNG_REGION_NAME,
  BANDUNG_SOURCE_PAGE_URL,
  BANDUNG_STREAM_HEADERS,
} from "./bandung.constants";
import { mapBandungCamera } from "./bandung.helpers";
import { PelindungBandungCctvItem } from "./bandung.types";

export class BandungRegionService implements IRegionProvider {
  readonly regionCode = BANDUNG_REGION_CODE;
  readonly regionName = BANDUNG_REGION_NAME;
  readonly sourceUrl = BANDUNG_SOURCE_PAGE_URL;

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
          const response = await axios.get<PelindungBandungCctvItem[]>(
            BANDUNG_API_URL,
            {
              headers: BANDUNG_API_HEADERS,
              timeout: getSettings().upstream.requestTimeoutMs,
            }
          );

          if (!Array.isArray(response.data)) {
            throw new BadGatewayError(
              "Unexpected response format from Pelindung Bandung API"
            );
          }

          return response.data
            .map(mapBandungCamera)
            .filter((camera) => Boolean(camera.id && camera.streamUrl));
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Bandung CCTV list: ${error?.message || "Unknown error"}`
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

    // Fallback refresh once in case upstream added or rotated IDs recently.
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
      headers: BANDUNG_STREAM_HEADERS,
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
      headers: BANDUNG_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
