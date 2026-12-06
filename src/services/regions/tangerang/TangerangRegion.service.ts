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
  TANGERANG_API_BASE_URL,
  TANGERANG_API_HEADERS,
  TANGERANG_REGION_CODE,
  TANGERANG_REGION_NAME,
  TANGERANG_SOURCE_PAGE_URL,
  TANGERANG_STREAM_HEADERS,
} from "./tangerang.constants";
import { mapTangerangCamera } from "./tangerang.helpers";
import {
  TangerangPosdugaDetailResponse,
  TangerangPosdugaFeature,
  TangerangPosdugaListResponse,
} from "./tangerang.types";

const DETAIL_CONCURRENCY = 6;

export class TangerangRegionService implements IRegionProvider {
  readonly regionCode = TANGERANG_REGION_CODE;
  readonly regionName = TANGERANG_REGION_NAME;
  readonly sourceUrl = TANGERANG_SOURCE_PAGE_URL;

  getRegionInfo(): RegionInfo {
    return {
      code: this.regionCode,
      name: this.regionName,
      sourceUrl: this.sourceUrl,
    };
  }

  private async fetchStationDetail(
    id: string
  ): Promise<TangerangPosdugaDetailResponse["data"] | undefined> {
    try {
      const response = await axios.get<TangerangPosdugaDetailResponse>(
        `${TANGERANG_API_BASE_URL}/posduga/${encodeURIComponent(id)}`,
        {
          headers: TANGERANG_API_HEADERS,
          timeout: getSettings().upstream.requestTimeoutMs,
        }
      );
      return response.data?.data;
    } catch {
      return undefined;
    }
  }

  async listCameras(forceRefresh = false): Promise<CctvCamera[]> {
    return cctvListCache.getOrLoad(
      this.regionCode,
      forceRefresh,
      async () => {
        try {
          const response = await axios.get<TangerangPosdugaListResponse>(
            `${TANGERANG_API_BASE_URL}/posduga`,
            {
              headers: TANGERANG_API_HEADERS,
              timeout: getSettings().upstream.requestTimeoutMs,
            }
          );

          const features = response.data?.data?.lokasi_map;
          if (!Array.isArray(features)) {
            throw new BadGatewayError(
              "Unexpected response format from Kota Tangerang SIPANTAU API"
            );
          }

          const cameras: CctvCamera[] = [];
          for (let i = 0; i < features.length; i += DETAIL_CONCURRENCY) {
            const batch: TangerangPosdugaFeature[] = features.slice(
              i,
              i + DETAIL_CONCURRENCY
            );
            const batchResults = await Promise.all(
              batch.map(async (feature) => {
                const id = feature.data?.id;
                if (!id) return null;
                const detail = await this.fetchStationDetail(id);
                return mapTangerangCamera(feature, detail);
              })
            );
            for (const cam of batchResults) {
              if (cam) cameras.push(cam);
            }
          }

          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No live CCTV streams could be resolved from Kota Tangerang SIPANTAU API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kota Tangerang CCTV list: ${error?.message || "Unknown error"}`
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

    // Fast path: go2rtc serves live 1080p JPEG snapshots directly when default JPEG & no resize requested.
    const frameUrl =
      typeof camera.raw?.frameUrl === "string" ? camera.raw.frameUrl : "";
    const format = options.format || getSettings().capture.defaultScreenshotFormat;
    if (frameUrl && format === "jpeg" && !options.width) {
      try {
        const res = await axios.get<ArrayBuffer>(frameUrl, {
          headers: TANGERANG_STREAM_HEADERS,
          responseType: "arraybuffer",
          timeout: getSettings().capture.timeoutMs,
        });
        const buffer = Buffer.from(res.data);
        if (buffer.length > 2 && buffer[0] === 0xff && buffer[1] === 0xd8) {
          return {
            buffer,
            mimeType: "image/jpeg",
            extension: "jpg",
            sizeBytes: buffer.length,
            capturedAt: new Date().toISOString(),
          };
        }
      } catch {
        // Fall back to ffmpeg capture from stream.mp4 below
      }
    }

    return captureStreamScreenshot({
      streamUrl: camera.streamUrl,
      headers: TANGERANG_STREAM_HEADERS,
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
      headers: TANGERANG_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
