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
  MAGETAN_PAGE_HEADERS,
  MAGETAN_REGION_CODE,
  MAGETAN_REGION_NAME,
  MAGETAN_SOURCE_PAGE_URL,
  MAGETAN_STREAM_HEADERS,
} from "./magetan.constants";
import { parseMagetanCamerasFromHtml } from "./magetan.helpers";

// Force IPv4, compact X25519:P-256 TLS ClientHello, and HTTP keep-alive so middleboxes on
// saranganvision.my.id stream ports do not drop fragmented handshakes or extra TLS sockets.
const MAGETAN_HTTPS_AGENT = new https.Agent({
  family: 4,
  keepAlive: true,
  ecdhCurve: "X25519:P-256",
  rejectUnauthorized: false,
});

export class MagetanRegionService implements IRegionProvider {
  readonly regionCode = MAGETAN_REGION_CODE;
  readonly regionName = MAGETAN_REGION_NAME;
  readonly sourceUrl = MAGETAN_SOURCE_PAGE_URL;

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
          const response = await axios.get<string>(MAGETAN_SOURCE_PAGE_URL, {
            headers: MAGETAN_PAGE_HEADERS,
            httpsAgent: MAGETAN_HTTPS_AGENT,
            responseType: "text",
            timeout: getSettings().upstream.requestTimeoutMs,
          });

          const cameras = parseMagetanCamerasFromHtml(
            String(response.data ?? "")
          );
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on Kabupaten Magetan (Sarangan Vision) portal"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Magetan CCTV list: ${error?.message || "Unknown error"}`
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
      headers: MAGETAN_STREAM_HEADERS,
      httpsAgent: MAGETAN_HTTPS_AGENT,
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
      headers: MAGETAN_STREAM_HEADERS,
      httpsAgent: MAGETAN_HTTPS_AGENT,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
