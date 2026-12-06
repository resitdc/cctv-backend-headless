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
  SAMPANG_CATEGORIES,
  SAMPANG_PAGE_HEADERS,
  SAMPANG_REGION_CODE,
  SAMPANG_REGION_NAME,
  SAMPANG_SOURCE_PAGE_URL,
  SAMPANG_STREAM_HEADERS,
} from "./sampang.constants";
import {
  mapSampangCameras,
  parseSampangCardsFromHtml,
  parseSampangGroupOptions,
} from "./sampang.helpers";
import { SampangGroupOption, SampangParsedCard } from "./sampang.types";

export class SampangRegionService implements IRegionProvider {
  readonly regionCode = SAMPANG_REGION_CODE;
  readonly regionName = SAMPANG_REGION_NAME;
  readonly sourceUrl = SAMPANG_SOURCE_PAGE_URL;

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

          const groupLists = await Promise.all(
            SAMPANG_CATEGORIES.map(async (category) => {
              const res = await axios.get<string>(SAMPANG_SOURCE_PAGE_URL, {
                params: { categ: "submit", switchcheckbox: "", r3: category },
                headers: SAMPANG_PAGE_HEADERS,
                responseType: "text",
                timeout,
              });
              return parseSampangGroupOptions(
                String(res.data ?? ""),
                category
              );
            })
          );

          const uniqueGroups = new Map<string, SampangGroupOption>();
          for (const group of groupLists.flat()) {
            const key = `${group.category}:${group.groupId}`;
            if (!uniqueGroups.has(key)) {
              uniqueGroups.set(key, group);
            }
          }

          const cardLists = await Promise.all(
            Array.from(uniqueGroups.values()).map(async (group) => {
              const res = await axios.get<string>(SAMPANG_SOURCE_PAGE_URL, {
                params: {
                  categ: "submit",
                  switchcheckbox: "",
                  r3: group.category,
                  group: group.groupId,
                },
                headers: SAMPANG_PAGE_HEADERS,
                responseType: "text",
                timeout,
              });
              return parseSampangCardsFromHtml(String(res.data ?? ""), group);
            })
          );

          const allCards: SampangParsedCard[] = cardLists.flat();
          const cameras = mapSampangCameras(allCards);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on Kabupaten Sampang portal"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Sampang CCTV list: ${error?.message || "Unknown error"}`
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
      headers: SAMPANG_STREAM_HEADERS,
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
      headers: SAMPANG_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
