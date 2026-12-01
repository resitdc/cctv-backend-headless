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
  JAKARTA_API_HEADERS,
  JAKARTA_API_URL,
  JAKARTA_REGION_CODE,
  JAKARTA_REGION_NAME,
  JAKARTA_SOURCE_PAGE_URL,
  JAKARTA_STREAM_HEADERS,
} from "./jakarta.constants";
import {
  parseJakartaCardsHtml,
  parseJakartaTotalPages,
} from "./jakarta.helpers";
import { JakCctvApiResponse } from "./jakarta.types";

export class JakartaRegionService implements IRegionProvider {
  readonly regionCode = JAKARTA_REGION_CODE;
  readonly regionName = JAKARTA_REGION_NAME;
  readonly sourceUrl = JAKARTA_SOURCE_PAGE_URL;

  getRegionInfo(): RegionInfo {
    return {
      code: this.regionCode,
      name: this.regionName,
      sourceUrl: this.sourceUrl,
    };
  }

  private async fetchPage(page: number): Promise<JakCctvApiResponse> {
    const response = await axios.get<JakCctvApiResponse>(JAKARTA_API_URL, {
      params: { q: "", page },
      headers: JAKARTA_API_HEADERS,
      timeout: getSettings().upstream.requestTimeoutMs,
    });

    if (!response.data || typeof response.data.cards !== "string") {
      throw new BadGatewayError(
        `Unexpected response format from JakCCTV API on page ${page}`
      );
    }

    return response.data;
  }

  async listCameras(forceRefresh = false): Promise<CctvCamera[]> {
    return cctvListCache.getOrLoad(
      this.regionCode,
      forceRefresh,
      async () => {
        try {
          const firstPage = await this.fetchPage(1);
          const totalPages = parseJakartaTotalPages(firstPage);

          const remainingPages =
            totalPages > 1
              ? await Promise.all(
                  Array.from({ length: totalPages - 1 }, (_, i) =>
                    this.fetchPage(i + 2)
                  )
                )
              : [];

          const allPages = [firstPage, ...remainingPages];
          const seenIds = new Set<string>();
          const cameras: CctvCamera[] = [];

          for (const pageData of allPages) {
            const parsed = parseJakartaCardsHtml(pageData.cards);
            for (const cam of parsed) {
              if (!seenIds.has(cam.id)) {
                seenIds.add(cam.id);
                cameras.push(cam);
              }
            }
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Jakarta CCTV list: ${error?.message || "Unknown error"}`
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
      headers: JAKARTA_STREAM_HEADERS,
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
      headers: JAKARTA_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
