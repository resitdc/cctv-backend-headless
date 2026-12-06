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
  BANDUNG_KAB_PAGE_HEADERS,
  BANDUNG_KAB_REGION_CODE,
  BANDUNG_KAB_REGION_NAME,
  BANDUNG_KAB_SOURCE_PAGE_URL,
  BANDUNG_KAB_STREAM_HEADERS,
} from "./bandungKab.constants";
import {
  extractBandungKabCamerasFromHtml,
  mapBandungKabCamera,
} from "./bandungKab.helpers";

export class BandungKabRegionService implements IRegionProvider {
  readonly regionCode = BANDUNG_KAB_REGION_CODE;
  readonly regionName = BANDUNG_KAB_REGION_NAME;
  readonly sourceUrl = BANDUNG_KAB_SOURCE_PAGE_URL;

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
          const response = await axios.get<string>(
            BANDUNG_KAB_SOURCE_PAGE_URL,
            {
              headers: BANDUNG_KAB_PAGE_HEADERS,
              responseType: "text",
              timeout: getSettings().upstream.requestTimeoutMs,
            }
          );

          if (typeof response.data !== "string") {
            throw new BadGatewayError(
              "Unexpected response format from Kabupaten Bandung CCTV page"
            );
          }

          const rawCameras = extractBandungKabCamerasFromHtml(response.data);
          if (rawCameras.length === 0) {
            throw new BadGatewayError(
              "Could not extract CCTV list from Kabupaten Bandung HTML"
            );
          }

          return rawCameras
            .map(mapBandungKabCamera)
            .filter((camera) => Boolean(camera.id && camera.streamUrl));
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Bandung CCTV list: ${error?.message || "Unknown error"}`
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
      headers: BANDUNG_KAB_STREAM_HEADERS,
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
      headers: BANDUNG_KAB_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
