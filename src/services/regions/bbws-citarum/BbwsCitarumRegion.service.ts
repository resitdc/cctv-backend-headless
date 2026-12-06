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
  BBWS_CITARUM_API_HEADERS,
  BBWS_CITARUM_API_URL,
  BBWS_CITARUM_REGION_CODE,
  BBWS_CITARUM_REGION_NAME,
  BBWS_CITARUM_SOURCE_PAGE_URL,
} from "./bbwsCitarum.constants";
import {
  collectCitarumJsmpegBuffer,
  mapBbwsCitarumCameras,
} from "./bbwsCitarum.helpers";
import { BbwsCitarumApiResponse } from "./bbwsCitarum.types";

export class BbwsCitarumRegionService implements IRegionProvider {
  readonly regionCode = BBWS_CITARUM_REGION_CODE;
  readonly regionName = BBWS_CITARUM_REGION_NAME;
  readonly sourceUrl = BBWS_CITARUM_SOURCE_PAGE_URL;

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
          const response = await axios.post<BbwsCitarumApiResponse>(
            BBWS_CITARUM_API_URL,
            {},
            {
              headers: BBWS_CITARUM_API_HEADERS,
              timeout: getSettings().upstream.requestTimeoutMs,
            }
          );

          const items = Array.isArray(response.data?.resultData)
            ? response.data.resultData
            : [];
          const cameras = mapBbwsCitarumCameras(items);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No active CCTV cameras found on FFWS BBWS Citarum API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch FFWS BBWS Citarum CCTV list: ${error?.message || "Unknown error"}`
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
    const tsBuffer = await collectCitarumJsmpegBuffer({
      wsUrl: camera.streamUrl,
      firstFrameTimeoutMs: Math.min(9000, Math.floor(timeoutMs * 0.5)),
      collectDurationMs: 2600,
      minCollectMs: 1100,
      stopWhenBytesAtLeast: 180 * 1024,
    });

    return captureBufferedScreenshot({
      inputBuffer: tsBuffer,
      inputExtension: "ts",
      inputFormat: "mpegts",
      format: options.format,
      width: options.width,
      timeoutMs,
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
      options.durationSeconds ??
      getSettings().capture.defaultClipDurationSeconds;
    const timeoutMs = getSettings().capture.timeoutMs;
    const collectDurationMs = Math.min(
      Math.max(2500, timeoutMs - 5000),
      Math.ceil((durationSeconds + 1.6) * 1000)
    );

    const tsBuffer = await collectCitarumJsmpegBuffer({
      wsUrl: camera.streamUrl,
      firstFrameTimeoutMs: Math.min(9000, Math.floor(timeoutMs * 0.45)),
      collectDurationMs,
    });

    return captureBufferedClip({
      inputBuffer: tsBuffer,
      inputExtension: "ts",
      inputFormat: "mpegts",
      durationSeconds,
      width: options.width,
      timeoutMs,
    });
  }
}
