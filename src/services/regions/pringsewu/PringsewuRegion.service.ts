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
} from "@utils/mediaCapture";
import { IRegionProvider } from "../base/RegionProvider.interface";
import {
  PRINGSEWU_PAGE_HEADERS,
  PRINGSEWU_REGION_CODE,
  PRINGSEWU_REGION_NAME,
  PRINGSEWU_SOURCE_PAGE_URL,
  PRINGSEWU_STREAM_HEADERS,
} from "./pringsewu.constants";
import { parsePringsewuCamerasFromHtml } from "./pringsewu.helpers";

// Both cctv.pringsewukab.go.id and stream.pringsewukab.go.id omit their intermediate CA chain.
const PRINGSEWU_HTTPS_AGENT = new https.Agent({ rejectUnauthorized: false });

export class PringsewuRegionService implements IRegionProvider {
  readonly regionCode = PRINGSEWU_REGION_CODE;
  readonly regionName = PRINGSEWU_REGION_NAME;
  readonly sourceUrl = PRINGSEWU_SOURCE_PAGE_URL;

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
          const response = await axios.get<string>(PRINGSEWU_SOURCE_PAGE_URL, {
            headers: PRINGSEWU_PAGE_HEADERS,
            httpsAgent: PRINGSEWU_HTTPS_AGENT,
            responseType: "text",
            timeout: getSettings().upstream.requestTimeoutMs,
          });

          const cameras = parsePringsewuCamerasFromHtml(
            String(response.data ?? "")
          );
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on Kabupaten Pringsewu portal"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Pringsewu CCTV list: ${error?.message || "Unknown error"}`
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
      headers: PRINGSEWU_STREAM_HEADERS,
      httpsAgent: PRINGSEWU_HTTPS_AGENT,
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
      headers: PRINGSEWU_STREAM_HEADERS,
      httpsAgent: PRINGSEWU_HTTPS_AGENT,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
