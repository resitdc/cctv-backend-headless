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
  PEKALONGAN_API_HEADERS,
  PEKALONGAN_CONFIG_API_URL,
  PEKALONGAN_REGION_CODE,
  PEKALONGAN_REGION_NAME,
  PEKALONGAN_SOURCE_PAGE_URL,
  PEKALONGAN_STREAM_HEADERS,
} from "./pekalongan.constants";
import { mapPekalonganCameras } from "./pekalongan.helpers";
import { PekalonganConfigResponse } from "./pekalongan.types";

const WARMUP_MAX_ATTEMPTS = 12;
const WARMUP_INTERVAL_MS = 1000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export class PekalonganRegionService implements IRegionProvider {
  readonly regionCode = PEKALONGAN_REGION_CODE;
  readonly regionName = PEKALONGAN_REGION_NAME;
  readonly sourceUrl = PEKALONGAN_SOURCE_PAGE_URL;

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
          const response = await axios.get<PekalonganConfigResponse>(
            PEKALONGAN_CONFIG_API_URL,
            {
              headers: PEKALONGAN_API_HEADERS,
              timeout: getSettings().upstream.requestTimeoutMs,
            }
          );

          const streams = response.data?.streams;
          if (!streams || typeof streams !== "object") {
            throw new BadGatewayError(
              "Unexpected response format from Kota Pekalongan CCTV config API"
            );
          }

          const cameras = mapPekalonganCameras(streams);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No public CCTV cameras found in Kota Pekalongan CCTV config"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kota Pekalongan CCTV list: ${error?.message || "Unknown error"}`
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

  /**
   * RTSPtoWeb on-demand HLS returns HTTP 503 on the first 1-2 requests while it
   * initializes the RTSP pull and generates initial MPEG-TS segments.
   */
  private async waitForHlsWarmup(streamUrl: string): Promise<void> {
    for (let attempt = 0; attempt < WARMUP_MAX_ATTEMPTS; attempt += 1) {
      const res = await axios.get<string>(streamUrl, {
        headers: PEKALONGAN_STREAM_HEADERS,
        responseType: "text",
        timeout: 8000,
        validateStatus: () => true,
      });

      if (
        res.status === 200 &&
        typeof res.data === "string" &&
        res.data.includes("#EXTINF")
      ) {
        return;
      }

      if (res.status !== 503 && res.status !== 502 && res.status !== 200) {
        throw new BadGatewayError(
          `Kota Pekalongan HLS stream unavailable (HTTP ${res.status})`
        );
      }

      await sleep(WARMUP_INTERVAL_MS);
    }

    throw new BadGatewayError(
      "Kota Pekalongan on-demand HLS stream did not warm up in time"
    );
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

    await this.waitForHlsWarmup(camera.streamUrl);

    return captureStreamScreenshot({
      streamUrl: camera.streamUrl,
      headers: PEKALONGAN_STREAM_HEADERS,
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

    await this.waitForHlsWarmup(camera.streamUrl);

    return captureStreamClip({
      streamUrl: camera.streamUrl,
      headers: PEKALONGAN_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
