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
  captureAxiosFmp4HlsClip,
  captureAxiosFmp4HlsScreenshot,
  captureAxiosHlsClip,
  captureAxiosHlsScreenshot,
} from "@utils/mediaCapture";
import { IRegionProvider } from "../base/RegionProvider.interface";
import {
  BPJT_TOL_PAGE_HEADERS,
  BPJT_TOL_REGION_CODE,
  BPJT_TOL_REGION_NAME,
  BPJT_TOL_SOURCE_PAGE_URL,
  BPJT_TOL_STREAM_HEADERS,
} from "./bpjt-tol.constants";
import { parseBpjtTolCamerasFromHtml } from "./bpjt-tol.helpers";

// Some toll operator (BUJT) HLS hosts on custom ports omit intermediate TLS certificates.
const BPJT_STREAM_HTTPS_AGENT = new https.Agent({ rejectUnauthorized: false });

export class BpjtTolRegionService implements IRegionProvider {
  readonly regionCode = BPJT_TOL_REGION_CODE;
  readonly regionName = BPJT_TOL_REGION_NAME;
  readonly sourceUrl = BPJT_TOL_SOURCE_PAGE_URL;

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
          const response = await axios.get<string>(BPJT_TOL_SOURCE_PAGE_URL, {
            headers: BPJT_TOL_PAGE_HEADERS,
            responseType: "text",
            timeout: getSettings().upstream.requestTimeoutMs,
          });

          const cameras = parseBpjtTolCamerasFromHtml(
            String(response.data ?? "")
          );
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No HLS CCTV cameras found on BPJT Jalan Tol portal"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch BPJT Jalan Tol CCTV list: ${error?.message || "Unknown error"}`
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

  private async isFmp4Playlist(streamUrl: string): Promise<boolean> {
    try {
      const res = await axios.get<string>(streamUrl, {
        headers: BPJT_TOL_STREAM_HEADERS,
        httpsAgent: BPJT_STREAM_HTTPS_AGENT,
        responseType: "text",
        timeout: Math.min(8000, getSettings().upstream.requestTimeoutMs),
        validateStatus: () => true,
      });
      const body = String(res.data ?? "");
      return /#EXT-X-MAP:/i.test(body) || /\.mp4(\?|$)/i.test(body);
    } catch {
      return false;
    }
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

    const fmp4 = await this.isFmp4Playlist(camera.streamUrl);
    if (fmp4) {
      return captureAxiosFmp4HlsScreenshot({
        streamUrl: camera.streamUrl,
        headers: BPJT_TOL_STREAM_HEADERS,
        httpsAgent: BPJT_STREAM_HTTPS_AGENT,
        format: options.format,
        width: options.width,
      });
    }

    return captureAxiosHlsScreenshot({
      streamUrl: camera.streamUrl,
      headers: BPJT_TOL_STREAM_HEADERS,
      httpsAgent: BPJT_STREAM_HTTPS_AGENT,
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

    const fmp4 = await this.isFmp4Playlist(camera.streamUrl);
    if (fmp4) {
      return captureAxiosFmp4HlsClip({
        streamUrl: camera.streamUrl,
        headers: BPJT_TOL_STREAM_HEADERS,
        httpsAgent: BPJT_STREAM_HTTPS_AGENT,
        durationSeconds: options.durationSeconds,
        width: options.width,
      });
    }

    return captureAxiosHlsClip({
      streamUrl: camera.streamUrl,
      headers: BPJT_TOL_STREAM_HEADERS,
      httpsAgent: BPJT_STREAM_HTTPS_AGENT,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
