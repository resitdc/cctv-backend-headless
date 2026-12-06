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
import { BadGatewayError } from "@utils/errors";
import {
  captureBufferedClip,
  captureBufferedScreenshot,
} from "@utils/mediaCapture";
import { IRegionProvider } from "../base/RegionProvider.interface";
import {
  PONOROGO_API_BASE_URL,
  PONOROGO_API_HEADERS,
  PONOROGO_REGION_CODE,
  PONOROGO_REGION_NAME,
  PONOROGO_SOURCE_PAGE_URL,
} from "./ponorogo.constants";
import {
  collectPonorogoWsMseBuffer,
  mapPonorogoCameras,
} from "./ponorogo.helpers";
import {
  PonorogoCamerasResponse,
  PonorogoStreamTokenResponse,
} from "./ponorogo.types";

interface CachedPonorogoStream {
  wsUrl: string;
  expiresAtMs: number;
}

export class PonorogoRegionService implements IRegionProvider {
  readonly regionCode = PONOROGO_REGION_CODE;
  readonly regionName = PONOROGO_REGION_NAME;
  readonly sourceUrl = PONOROGO_SOURCE_PAGE_URL;

  private readonly streamCache = new Map<string, CachedPonorogoStream>();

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
          const response = await axios.get<PonorogoCamerasResponse>(
            `${PONOROGO_API_BASE_URL}/cameras`,
            {
              headers: PONOROGO_API_HEADERS,
              timeout: getSettings().upstream.requestTimeoutMs,
            }
          );

          const items = response.data?.data;
          if (!Array.isArray(items)) {
            throw new BadGatewayError(
              "Unexpected response format from Kabupaten Ponorogo Gasta API"
            );
          }

          const cameras = mapPonorogoCameras(items);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras returned by Kabupaten Ponorogo Gasta API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Ponorogo CCTV list: ${error?.message || "Unknown error"}`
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

  private async resolveSignedWsUrl(
    cameraId: string,
    forceRefresh = false
  ): Promise<string> {
    if (!forceRefresh) {
      const cached = this.streamCache.get(cameraId);
      if (cached && Date.now() < cached.expiresAtMs) {
        return cached.wsUrl;
      }
    }

    const response = await axios.get<PonorogoStreamTokenResponse>(
      `${PONOROGO_API_BASE_URL}/cameras/${encodeURIComponent(cameraId)}/stream`,
      {
        headers: PONOROGO_API_HEADERS,
        timeout: getSettings().upstream.requestTimeoutMs,
      }
    );

    const streamUrl = response.data?.data?.stream_url?.trim();
    if (!streamUrl || !/^https?:\/\//i.test(streamUrl)) {
      throw new BadGatewayError(
        `Failed to resolve Ponorogo stream token for camera '${cameraId}'`
      );
    }

    const wsUrl = streamUrl.replace(/^http/i, "ws");
    const parsedExp = response.data?.data?.expires_at
      ? Date.parse(response.data.data.expires_at)
      : NaN;
    const expiresAtMs = Number.isFinite(parsedExp)
      ? parsedExp - 30000
      : Date.now() + 240000;

    this.streamCache.set(cameraId, { wsUrl, expiresAtMs });
    return wsUrl;
  }

  private async withTokenRetry<T>(
    cameraId: string,
    fn: (wsUrl: string) => Promise<T>
  ): Promise<T> {
    const wsUrl = await this.resolveSignedWsUrl(cameraId, false);
    try {
      return await fn(wsUrl);
    } catch {
      this.streamCache.delete(cameraId);
      const freshUrl = await this.resolveSignedWsUrl(cameraId, true);
      return fn(freshUrl);
    }
  }

  async captureScreenshot(
    camera: CctvCamera,
    options: ScreenshotOptions = {}
  ): Promise<MediaCaptureOutput> {
    const timeoutMs = getSettings().capture.timeoutMs;
    return this.withTokenRetry(camera.id, async (wsUrl) => {
      const fmp4Buffer = await collectPonorogoWsMseBuffer({
        wsUrl,
        firstFrameTimeoutMs: Math.min(8000, Math.floor(timeoutMs * 0.45)),
        collectDurationMs: 3600,
        stopWhenBytesAtLeast: 320 * 1024,
        minBinaryChunks: 25,
      });

      return captureBufferedScreenshot({
        inputBuffer: fmp4Buffer,
        inputExtension: "mp4",
        inputFormat: "mp4",
        format: options.format,
        width: options.width,
      });
    });
  }

  async captureClip(
    camera: CctvCamera,
    options: ClipOptions = {}
  ): Promise<MediaCaptureOutput> {
    const durationSeconds =
      options.durationSeconds ?? getSettings().capture.defaultClipDurationSeconds;
    const timeoutMs = getSettings().capture.timeoutMs;
    const maxCollectMs = Math.max(2500, timeoutMs - 6000);
    const collectDurationMs = Math.min(
      maxCollectMs,
      Math.ceil((durationSeconds + 2.5) * 1000)
    );

    return this.withTokenRetry(camera.id, async (wsUrl) => {
      const fmp4Buffer = await collectPonorogoWsMseBuffer({
        wsUrl,
        firstFrameTimeoutMs: Math.min(8000, Math.floor(timeoutMs * 0.4)),
        collectDurationMs,
      });

      return captureBufferedClip({
        inputBuffer: fmp4Buffer,
        inputExtension: "mp4",
        inputFormat: "mp4",
        durationSeconds,
        width: options.width,
      });
    });
  }
}
