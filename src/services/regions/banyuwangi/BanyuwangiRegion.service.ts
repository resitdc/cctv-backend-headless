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
  BANYUWANGI_API_HEADERS,
  BANYUWANGI_API_URL,
  BANYUWANGI_ORIGIN,
  BANYUWANGI_PLAYBACK_SESSION_URL,
  BANYUWANGI_REGION_CODE,
  BANYUWANGI_REGION_NAME,
  BANYUWANGI_SOURCE_PAGE_URL,
  BANYUWANGI_STREAM_HEADERS,
} from "./banyuwangi.constants";
import { mapBanyuwangiCameras } from "./banyuwangi.helpers";
import {
  BanyuwangiPlaybackSessionResponse,
  BanyuwangiRawCameraItem,
} from "./banyuwangi.types";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const extractCookieHeader = (
  setCookieHeaders: string[] | string | undefined
): string => {
  if (!setCookieHeaders) return "";
  const list = Array.isArray(setCookieHeaders)
    ? setCookieHeaders
    : [setCookieHeaders];
  return list
    .map((entry) => entry.split(";")[0]?.trim())
    .filter(Boolean)
    .join("; ");
};

export class BanyuwangiRegionService implements IRegionProvider {
  readonly regionCode = BANYUWANGI_REGION_CODE;
  readonly regionName = BANYUWANGI_REGION_NAME;
  readonly sourceUrl = BANYUWANGI_SOURCE_PAGE_URL;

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
          const response = await axios.get<BanyuwangiRawCameraItem[]>(
            BANYUWANGI_API_URL,
            {
              headers: BANYUWANGI_API_HEADERS,
              timeout: getSettings().upstream.requestTimeoutMs,
            }
          );

          const items = Array.isArray(response.data) ? response.data : [];
          const cameras = mapBanyuwangiCameras(items);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on Kabupaten Banyuwangi API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Banyuwangi CCTV list: ${error?.message || "Unknown error"}`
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
   * Starts an on-demand playback session so the upstream media node spins up
   * the HLS stream and returns the signed `cctv_playback` cookie.
   */
  private async startPlaybackSession(
    camera: CctvCamera
  ): Promise<{ streamUrl: string; headers: Record<string, string> }> {
    const response = await axios.post<BanyuwangiPlaybackSessionResponse>(
      BANYUWANGI_PLAYBACK_SESSION_URL(camera.id),
      {},
      {
        headers: BANYUWANGI_API_HEADERS,
        timeout: getSettings().upstream.requestTimeoutMs,
        validateStatus: () => true,
      }
    );

    if (response.status !== 200) {
      throw new BadGatewayError(
        `Kabupaten Banyuwangi playback-session returned HTTP ${response.status}`
      );
    }

    const cookieHeader = extractCookieHeader(response.headers["set-cookie"]);
    const playlistPath =
      typeof response.data?.playlist === "string" && response.data.playlist
        ? response.data.playlist
        : "";
    const streamUrl = playlistPath
      ? new URL(playlistPath, BANYUWANGI_ORIGIN).toString()
      : camera.streamUrl;

    return {
      streamUrl,
      headers: {
        ...BANYUWANGI_STREAM_HEADERS,
        ...(cookieHeader ? { Cookie: cookieHeader } : {}),
      },
    };
  }

  private async runWithOnDemandRetry<T>(
    camera: CctvCamera,
    fn: (session: { streamUrl: string; headers: Record<string, string> }) => Promise<T>
  ): Promise<T> {
    const session = await this.startPlaybackSession(camera);

    let lastError: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await fn(session);
      } catch (err) {
        lastError = err;
        if (attempt < 2) {
          await sleep(1200);
        }
      }
    }
    throw lastError;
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

    return this.runWithOnDemandRetry(camera, (session) =>
      captureAxiosHlsScreenshot({
        streamUrl: session.streamUrl,
        headers: session.headers,
        format: options.format,
        width: options.width,
      })
    );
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

    return this.runWithOnDemandRetry(camera, (session) =>
      captureAxiosHlsClip({
        streamUrl: session.streamUrl,
        headers: session.headers,
        durationSeconds: options.durationSeconds,
        width: options.width,
      })
    );
  }
}
