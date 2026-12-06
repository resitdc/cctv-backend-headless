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
import { captureWhepClip, captureWhepScreenshot } from "@utils/whepCapture";
import { IRegionProvider } from "../base/RegionProvider.interface";
import {
  KEBUMEN_API_HEADERS,
  KEBUMEN_API_URL,
  KEBUMEN_REGION_CODE,
  KEBUMEN_REGION_NAME,
  KEBUMEN_SOURCE_PAGE_URL,
  KEBUMEN_STREAM_HEADERS,
} from "./kebumen.constants";
import { mapKebumenCameras } from "./kebumen.helpers";
import { KebumenCctvItem } from "./kebumen.types";

export class KebumenRegionService implements IRegionProvider {
  readonly regionCode = KEBUMEN_REGION_CODE;
  readonly regionName = KEBUMEN_REGION_NAME;
  readonly sourceUrl = KEBUMEN_SOURCE_PAGE_URL;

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
          const response = await axios.get<string>(KEBUMEN_API_URL, {
            headers: KEBUMEN_API_HEADERS,
            responseType: "text",
            timeout: getSettings().upstream.requestTimeoutMs,
          });

          const parsed = JSON.parse(String(response.data ?? "").trim()) as KebumenCctvItem[];
          const cameras = Array.isArray(parsed) ? mapKebumenCameras(parsed) : [];

          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No public WebRTC WHEP CCTV cameras found on Kabupaten Kebumen API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Kebumen CCTV list: ${error?.message || "Unknown error"}`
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
        `Camera ${camera.id} does not have a valid WHEP stream URL`
      );
    }

    return captureWhepScreenshot({
      whepUrl: camera.streamUrl,
      headers: KEBUMEN_STREAM_HEADERS,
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
        `Camera ${camera.id} does not have a valid WHEP stream URL`
      );
    }

    return captureWhepClip({
      whepUrl: camera.streamUrl,
      headers: KEBUMEN_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
