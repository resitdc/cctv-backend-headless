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
  TULUNGAGUNG_PAGE_HEADERS,
  TULUNGAGUNG_REGION_CODE,
  TULUNGAGUNG_REGION_NAME,
  TULUNGAGUNG_SITEMAP_URL,
  TULUNGAGUNG_SOURCE_PAGE_URL,
  TULUNGAGUNG_STREAM_HEADERS,
} from "./tulungagung.constants";
import { parseTulungagungCamerasFromSitemap } from "./tulungagung.helpers";

export class TulungagungRegionService implements IRegionProvider {
  readonly regionCode = TULUNGAGUNG_REGION_CODE;
  readonly regionName = TULUNGAGUNG_REGION_NAME;
  readonly sourceUrl = TULUNGAGUNG_SOURCE_PAGE_URL;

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
          const response = await axios.get<string>(TULUNGAGUNG_SITEMAP_URL, {
            headers: TULUNGAGUNG_PAGE_HEADERS,
            responseType: "text",
            timeout: getSettings().upstream.requestTimeoutMs,
          });

          const cameras = parseTulungagungCamerasFromSitemap(
            String(response.data ?? "")
          );
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on Kabupaten Tulungagung sitemap"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Tulungagung CCTV list: ${error?.message || "Unknown error"}`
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
      headers: TULUNGAGUNG_STREAM_HEADERS,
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
      headers: TULUNGAGUNG_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
