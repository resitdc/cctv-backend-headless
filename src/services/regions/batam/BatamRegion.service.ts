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
import { BadGatewayError } from "@utils/errors";
import {
  captureAxiosHlsClip,
  captureAxiosHlsScreenshot,
} from "@utils/mediaCapture";
import { IRegionProvider } from "../base/RegionProvider.interface";
import {
  BATAM_DETAIL_BASE_URL,
  BATAM_PAGE_HEADERS,
  BATAM_REGION_CODE,
  BATAM_REGION_NAME,
  BATAM_SOURCE_PAGE_URL,
  BATAM_STREAM_HEADERS,
} from "./batam.constants";
import {
  extractBatamStreamUrlFromDetailHtml,
  parseBatamCardsFromHtml,
} from "./batam.helpers";

const DETAIL_CONCURRENCY = 6;

export class BatamRegionService implements IRegionProvider {
  readonly regionCode = BATAM_REGION_CODE;
  readonly regionName = BATAM_REGION_NAME;
  readonly sourceUrl = BATAM_SOURCE_PAGE_URL;

  getRegionInfo(): RegionInfo {
    return {
      code: this.regionCode,
      name: this.regionName,
      sourceUrl: this.sourceUrl,
    };
  }

  private async fetchDetailStreamUrl(detailUrl: string): Promise<string> {
    try {
      const res = await axios.get<string>(detailUrl, {
        headers: BATAM_PAGE_HEADERS,
        responseType: "text",
        timeout: Math.min(getSettings().upstream.requestTimeoutMs, 10000),
        validateStatus: () => true,
      });
      if (res.status !== 200) return "";
      return extractBatamStreamUrlFromDetailHtml(String(res.data ?? "")) || "";
    } catch {
      return "";
    }
  }

  async listCameras(forceRefresh = false): Promise<CctvCamera[]> {
    return cctvListCache.getOrLoad(
      this.regionCode,
      forceRefresh,
      async () => {
        try {
          const response = await axios.get<string>(BATAM_SOURCE_PAGE_URL, {
            headers: BATAM_PAGE_HEADERS,
            responseType: "text",
            timeout: getSettings().upstream.requestTimeoutMs,
          });

          const cards = parseBatamCardsFromHtml(String(response.data ?? ""));
          if (cards.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on Kota Batam (Matanya Batam) portal"
            );
          }

          const cameras: CctvCamera[] = [];
          for (let i = 0; i < cards.length; i += DETAIL_CONCURRENCY) {
            const batch = cards.slice(i, i + DETAIL_CONCURRENCY);
            const resolvedBatch = await Promise.all(
              batch.map(async (card) => {
                const streamUrl = await this.fetchDetailStreamUrl(
                  card.detailUrl
                );
                return {
                  id: card.id,
                  region: BATAM_REGION_CODE,
                  name: card.name,
                  lat: null,
                  lng: null,
                  streamUrl,
                  sourcePageUrl: card.detailUrl,
                  agency: "Diskominfo Kota Batam",
                  raw: {
                    detailUrl: card.detailUrl,
                  },
                } satisfies CctvCamera;
              })
            );
            cameras.push(...resolvedBatch);
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kota Batam CCTV list: ${error?.message || "Unknown error"}`
          );
        }
      }
    );
  }

  private async ensureStreamUrl(camera: CctvCamera): Promise<string> {
    if (camera.streamUrl) {
      return camera.streamUrl;
    }

    const detailUrl =
      camera.sourcePageUrl ||
      `${BATAM_DETAIL_BASE_URL}/${encodeURIComponent(camera.id)}`;
    const resolved = await this.fetchDetailStreamUrl(detailUrl);
    if (!resolved) {
      throw new BadGatewayError(
        `Unable to resolve HLS stream URL for Kota Batam camera '${camera.id}'`
      );
    }
    return resolved;
  }

  async getCameraById(cameraId: string): Promise<CctvCamera | null> {
    const cameras = await this.listCameras(false);
    let found = cameras.find((cam) => cam.id === cameraId);
    if (!found) {
      const refreshed = await this.listCameras(true);
      found = refreshed.find((cam) => cam.id === cameraId);
    }
    if (!found) {
      return null;
    }

    if (!found.streamUrl) {
      const detailUrl =
        found.sourcePageUrl ||
        `${BATAM_DETAIL_BASE_URL}/${encodeURIComponent(found.id)}`;
      const streamUrl = await this.fetchDetailStreamUrl(detailUrl);
      if (streamUrl) {
        return { ...found, streamUrl };
      }
    }

    return found;
  }

  async captureScreenshot(
    camera: CctvCamera,
    options: ScreenshotOptions = {}
  ): Promise<MediaCaptureOutput> {
    const streamUrl = await this.ensureStreamUrl(camera);

    return captureAxiosHlsScreenshot({
      streamUrl,
      headers: {
        ...BATAM_STREAM_HEADERS,
        Referer: camera.sourcePageUrl || BATAM_SOURCE_PAGE_URL,
      },
      format: options.format,
      width: options.width,
    });
  }

  async captureClip(
    camera: CctvCamera,
    options: ClipOptions = {}
  ): Promise<MediaCaptureOutput> {
    const streamUrl = await this.ensureStreamUrl(camera);

    return captureAxiosHlsClip({
      streamUrl,
      headers: {
        ...BATAM_STREAM_HEADERS,
        Referer: camera.sourcePageUrl || BATAM_SOURCE_PAGE_URL,
      },
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
