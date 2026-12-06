import https from "https";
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
  PURWOREJO_API_HEADERS,
  PURWOREJO_LOCATIONS_API_URL,
  PURWOREJO_REGION_CODE,
  PURWOREJO_REGION_NAME,
  PURWOREJO_SOURCE_PAGE_URL,
  PURWOREJO_STREAM_HEADERS,
  PURWOREJO_VIDEOS_API_URL,
} from "./purworejo.constants";
import { mapPurworejoCameras } from "./purworejo.helpers";
import {
  PurworejoLocationItem,
  PurworejoVideoItem,
} from "./purworejo.types";

// Streaming host lemasjo.purworejokab.go.id:8181 serves an expired TLS certificate.
const PURWOREJO_HTTPS_AGENT = new https.Agent({ rejectUnauthorized: false });

export class PurworejoRegionService implements IRegionProvider {
  readonly regionCode = PURWOREJO_REGION_CODE;
  readonly regionName = PURWOREJO_REGION_NAME;
  readonly sourceUrl = PURWOREJO_SOURCE_PAGE_URL;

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
          const [videosRes, locationsRes] = await Promise.all([
            axios.get<PurworejoVideoItem[] | { data?: PurworejoVideoItem[] }>(
              PURWOREJO_VIDEOS_API_URL,
              {
                headers: PURWOREJO_API_HEADERS,
                httpsAgent: PURWOREJO_HTTPS_AGENT,
                timeout,
              }
            ),
            axios
              .get<PurworejoLocationItem[] | { data?: PurworejoLocationItem[] }>(
                PURWOREJO_LOCATIONS_API_URL,
                {
                  headers: PURWOREJO_API_HEADERS,
                  httpsAgent: PURWOREJO_HTTPS_AGENT,
                  timeout,
                }
              )
              .catch(() => ({ data: [] as PurworejoLocationItem[] })),
          ]);

          const videos = Array.isArray(videosRes.data)
            ? videosRes.data
            : Array.isArray(videosRes.data?.data)
              ? videosRes.data.data
              : [];

          const locations = Array.isArray(locationsRes.data)
            ? locationsRes.data
            : Array.isArray(locationsRes.data?.data)
              ? locationsRes.data.data
              : [];

          const cameras = mapPurworejoCameras(videos, locations);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on Kabupaten Purworejo LEKJO API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Purworejo CCTV list: ${error?.message || "Unknown error"}`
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
      headers: PURWOREJO_STREAM_HEADERS,
      httpsAgent: PURWOREJO_HTTPS_AGENT,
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
      headers: PURWOREJO_STREAM_HEADERS,
      httpsAgent: PURWOREJO_HTTPS_AGENT,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
