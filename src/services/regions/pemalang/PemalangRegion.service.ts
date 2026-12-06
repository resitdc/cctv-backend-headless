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
  PEMALANG_PAGE_HEADERS,
  PEMALANG_REGION_CODE,
  PEMALANG_REGION_NAME,
  PEMALANG_SOURCE_PAGE_URL,
  PEMALANG_STREAM_HEADERS,
} from "./pemalang.constants";
import {
  extractPemalangBundleUrl,
  parsePemalangCamerasFromBundle,
} from "./pemalang.helpers";

export class PemalangRegionService implements IRegionProvider {
  readonly regionCode = PEMALANG_REGION_CODE;
  readonly regionName = PEMALANG_REGION_NAME;
  readonly sourceUrl = PEMALANG_SOURCE_PAGE_URL;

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
          const indexRes = await axios.get<string>(PEMALANG_SOURCE_PAGE_URL, {
            headers: PEMALANG_PAGE_HEADERS,
            responseType: "text",
            timeout,
          });

          const bundleUrl = extractPemalangBundleUrl(
            String(indexRes.data ?? "")
          );
          if (!bundleUrl) {
            throw new BadGatewayError(
              "Could not locate Vite bundle URL on Kabupaten Pemalang portal"
            );
          }

          const bundleRes = await axios.get<string>(bundleUrl, {
            headers: PEMALANG_PAGE_HEADERS,
            responseType: "text",
            timeout,
          });

          const cameras = parsePemalangCamerasFromBundle(
            String(bundleRes.data ?? "")
          );
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found in Kabupaten Pemalang frontend bundle"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Pemalang CCTV list: ${error?.message || "Unknown error"}`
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
      headers: PEMALANG_STREAM_HEADERS,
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
      headers: PEMALANG_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
