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
  captureBufferedClip,
  captureBufferedScreenshot,
} from "@utils/mediaCapture";
import { IRegionProvider } from "../base/RegionProvider.interface";
import {
  MOJOKERTO_KAB_API_HEADERS,
  MOJOKERTO_KAB_API_URL,
  MOJOKERTO_KAB_REGION_CODE,
  MOJOKERTO_KAB_REGION_NAME,
  MOJOKERTO_KAB_SOURCE_PAGE_URL,
} from "./mojokertoKab.constants";
import {
  collectWebSocketFlvBuffer,
  mapMojokertoKabCameras,
} from "./mojokertoKab.helpers";
import { MojokertoKabAllCctvResponse } from "./mojokertoKab.types";

export class MojokertoKabRegionService implements IRegionProvider {
  readonly regionCode = MOJOKERTO_KAB_REGION_CODE;
  readonly regionName = MOJOKERTO_KAB_REGION_NAME;
  readonly sourceUrl = MOJOKERTO_KAB_SOURCE_PAGE_URL;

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
          const response = await axios.get<MojokertoKabAllCctvResponse>(
            MOJOKERTO_KAB_API_URL,
            {
              headers: MOJOKERTO_KAB_API_HEADERS,
              timeout: getSettings().upstream.requestTimeoutMs,
            }
          );

          const items = response.data?.data;
          if (!Array.isArray(items)) {
            throw new BadGatewayError(
              "Unexpected response format from ATCS Kabupaten Mojokerto API"
            );
          }

          const cameras = mapMojokertoKabCameras(items);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras returned by ATCS Kabupaten Mojokerto API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Mojokerto CCTV list: ${error?.message || "Unknown error"}`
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

    const timeoutMs = getSettings().capture.timeoutMs;
    const flvBuffer = await collectWebSocketFlvBuffer({
      wsUrl: camera.streamUrl,
      firstFrameTimeoutMs: Math.min(9000, Math.floor(timeoutMs * 0.5)),
      collectDurationMs: 1800,
      stopWhenBytesAtLeast: 256 * 1024,
      minBinaryChunks: 8,
    });

    return captureBufferedScreenshot({
      inputBuffer: flvBuffer,
      inputExtension: "flv",
      inputFormat: "flv",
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

    const durationSeconds =
      options.durationSeconds ?? getSettings().capture.defaultClipDurationSeconds;
    const timeoutMs = getSettings().capture.timeoutMs;
    const maxCollectMs = Math.max(2500, timeoutMs - 6000);
    const collectDurationMs = Math.min(
      maxCollectMs,
      Math.ceil((durationSeconds + 1.5) * 1000)
    );

    const flvBuffer = await collectWebSocketFlvBuffer({
      wsUrl: camera.streamUrl,
      firstFrameTimeoutMs: Math.min(9000, Math.floor(timeoutMs * 0.4)),
      collectDurationMs,
    });

    return captureBufferedClip({
      inputBuffer: flvBuffer,
      inputExtension: "flv",
      inputFormat: "flv",
      durationSeconds,
      width: options.width,
    });
  }
}
