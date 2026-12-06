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
  DENPASAR_API_HEADERS,
  DENPASAR_API_URL,
  DENPASAR_REGION_CODE,
  DENPASAR_REGION_NAME,
  DENPASAR_SOURCE_PAGE_URL,
  DENPASAR_STREAM_HEADERS,
} from "./denpasar.constants";
import { mapDenpasarCameras } from "./denpasar.helpers";
import {
  DenpasarDeviceApiResponse,
  DenpasarLocationItem,
} from "./denpasar.types";

export class DenpasarRegionService implements IRegionProvider {
  readonly regionCode = DENPASAR_REGION_CODE;
  readonly regionName = DENPASAR_REGION_NAME;
  readonly sourceUrl = DENPASAR_SOURCE_PAGE_URL;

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
          const timeout = getSettings().upstream.requestTimeoutMs;
          const allLocations: DenpasarLocationItem[] = [];
          let page = 1;
          let totalPages = 1;

          do {
            const response = await axios.get<DenpasarDeviceApiResponse>(
              DENPASAR_API_URL,
              {
                params: { page, paginate: 100, search: "" },
                headers: DENPASAR_API_HEADERS,
                timeout,
              }
            );

            const pageItems = Array.isArray(response.data?.data)
              ? response.data.data
              : [];
            allLocations.push(...pageItems);

            const reportedPages = Number(response.data?.meta?.pages ?? 1);
            totalPages =
              Number.isFinite(reportedPages) && reportedPages > 0
                ? Math.min(reportedPages, 20)
                : 1;
            page += 1;
          } while (page <= totalPages);

          const cameras = mapDenpasarCameras(allLocations);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No active CCTV cameras found on Kota Denpasar ATCS API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kota Denpasar CCTV list: ${error?.message || "Unknown error"}`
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
      headers: DENPASAR_STREAM_HEADERS,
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
      headers: DENPASAR_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
