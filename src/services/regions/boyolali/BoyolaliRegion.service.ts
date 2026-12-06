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
  captureStreamClip,
  captureStreamScreenshot,
} from "@utils/mediaCapture";
import { IRegionProvider } from "../base/RegionProvider.interface";
import {
  BOYOLALI_API_HEADERS,
  BOYOLALI_API_URL,
  BOYOLALI_REGION_CODE,
  BOYOLALI_REGION_NAME,
  BOYOLALI_SOURCE_PAGE_URL,
  BOYOLALI_STREAM_HEADERS,
} from "./boyolali.constants";
import { mapBoyolaliCameras } from "./boyolali.helpers";
import { BoyolaliDeviceItem } from "./boyolali.types";

// stream.boyolali.go.id & stream2.boyolali.go.id serve valid Sectigo wildcard certs without the R36 intermediate.
const BOYOLALI_STREAM_HTTPS_AGENT = new https.Agent({
  rejectUnauthorized: false,
});

export class BoyolaliRegionService implements IRegionProvider {
  readonly regionCode = BOYOLALI_REGION_CODE;
  readonly regionName = BOYOLALI_REGION_NAME;
  readonly sourceUrl = BOYOLALI_SOURCE_PAGE_URL;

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
          const response = await axios.get<string | BoyolaliDeviceItem[]>(
            BOYOLALI_API_URL,
            {
              headers: BOYOLALI_API_HEADERS,
              responseType: "text",
              timeout: getSettings().upstream.requestTimeoutMs,
            }
          );

          const parsed: BoyolaliDeviceItem[] =
            typeof response.data === "string"
              ? JSON.parse(response.data)
              : response.data;

          if (!Array.isArray(parsed)) {
            throw new BadGatewayError(
              "Unexpected response format from Pantau Boyolali API"
            );
          }

          const cameras = mapBoyolaliCameras(parsed);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras returned by Pantau Boyolali API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Boyolali CCTV list: ${error?.message || "Unknown error"}`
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

    if (/\.m3u8?(\?.*)?$/i.test(camera.streamUrl)) {
      return captureAxiosHlsScreenshot({
        streamUrl: camera.streamUrl,
        headers: BOYOLALI_STREAM_HEADERS,
        httpsAgent: BOYOLALI_STREAM_HTTPS_AGENT,
        format: options.format,
        width: options.width,
      });
    }

    return captureStreamScreenshot({
      streamUrl: camera.streamUrl,
      headers: BOYOLALI_STREAM_HEADERS,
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

    if (/\.m3u8?(\?.*)?$/i.test(camera.streamUrl)) {
      return captureAxiosHlsClip({
        streamUrl: camera.streamUrl,
        headers: BOYOLALI_STREAM_HEADERS,
        httpsAgent: BOYOLALI_STREAM_HTTPS_AGENT,
        durationSeconds: options.durationSeconds,
        width: options.width,
      });
    }

    return captureStreamClip({
      streamUrl: camera.streamUrl,
      headers: BOYOLALI_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
