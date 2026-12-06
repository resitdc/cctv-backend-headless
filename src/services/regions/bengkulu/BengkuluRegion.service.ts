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
  captureAxiosHlsClip,
  captureAxiosHlsScreenshot,
} from "@utils/mediaCapture";
import { IRegionProvider } from "../base/RegionProvider.interface";
import {
  BENGKULU_API_HEADERS,
  BENGKULU_API_URL,
  BENGKULU_REGION_CODE,
  BENGKULU_REGION_NAME,
  BENGKULU_SOURCE_PAGE_URL,
  BENGKULU_STREAM_HEADERS,
} from "./bengkulu.constants";
import { mapBengkuluCameras } from "./bengkulu.helpers";
import { BengkuluRawLocationGroup } from "./bengkulu.types";

const isMpegTsHlsUrl = (streamUrl: string): boolean => {
  return /[?&]mp4=0(?:&|$)/i.test(streamUrl);
};

export class BengkuluRegionService implements IRegionProvider {
  readonly regionCode = BENGKULU_REGION_CODE;
  readonly regionName = BENGKULU_REGION_NAME;
  readonly sourceUrl = BENGKULU_SOURCE_PAGE_URL;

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
          const response = await axios.get<BengkuluRawLocationGroup[]>(
            BENGKULU_API_URL,
            {
              headers: BENGKULU_API_HEADERS,
              timeout: getSettings().upstream.requestTimeoutMs,
            }
          );

          const groups = Array.isArray(response.data) ? response.data : [];
          const cameras = mapBengkuluCameras(groups);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on Kota Bengkulu API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kota Bengkulu CCTV list: ${error?.message || "Unknown error"}`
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

    if (isMpegTsHlsUrl(camera.streamUrl)) {
      try {
        return await captureAxiosHlsScreenshot({
          streamUrl: camera.streamUrl,
          headers: BENGKULU_STREAM_HEADERS,
          format: options.format,
          width: options.width,
        });
      } catch (tsError) {
        const fmp4Url =
          typeof camera.raw?.fmp4StreamUrl === "string"
            ? camera.raw.fmp4StreamUrl
            : "";
        if (!fmp4Url || fmp4Url === camera.streamUrl) {
          throw tsError;
        }
        return captureAxiosFmp4HlsScreenshot({
          streamUrl: fmp4Url,
          headers: BENGKULU_STREAM_HEADERS,
          format: options.format,
          width: options.width,
        });
      }
    }

    return captureAxiosFmp4HlsScreenshot({
      streamUrl: camera.streamUrl,
      headers: BENGKULU_STREAM_HEADERS,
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

    if (isMpegTsHlsUrl(camera.streamUrl)) {
      try {
        return await captureAxiosHlsClip({
          streamUrl: camera.streamUrl,
          headers: BENGKULU_STREAM_HEADERS,
          durationSeconds: options.durationSeconds,
          width: options.width,
        });
      } catch (tsError) {
        const fmp4Url =
          typeof camera.raw?.fmp4StreamUrl === "string"
            ? camera.raw.fmp4StreamUrl
            : "";
        if (!fmp4Url || fmp4Url === camera.streamUrl) {
          throw tsError;
        }
        return captureAxiosFmp4HlsClip({
          streamUrl: fmp4Url,
          headers: BENGKULU_STREAM_HEADERS,
          durationSeconds: options.durationSeconds,
          width: options.width,
        });
      }
    }

    return captureAxiosFmp4HlsClip({
      streamUrl: camera.streamUrl,
      headers: BENGKULU_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
