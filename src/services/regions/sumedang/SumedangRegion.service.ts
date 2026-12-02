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
  captureStreamClip,
  captureStreamScreenshot,
} from "@utils/mediaCapture";
import { IRegionProvider } from "../base/RegionProvider.interface";
import {
  SUMEDANG_API_BASE_URL,
  SUMEDANG_API_HEADERS,
  SUMEDANG_REGION_CODE,
  SUMEDANG_REGION_NAME,
  SUMEDANG_SOURCE_PAGE_URL,
  SUMEDANG_STREAM_HEADERS,
} from "./sumedang.constants";
import {
  extractCookieHeader,
  mapSumedangCamera,
  toAbsoluteSumedangUrl,
} from "./sumedang.helpers";
import {
  SumedangCameraDetail,
  SumedangCameraItem,
  SumedangListResponse,
  SumedangStreamSessionResponse,
} from "./sumedang.types";

interface ActiveStreamSession {
  streamUrl: string;
  headers: Record<string, string>;
  expiresAtMs: number;
}

const STANDBY_SESSION_TTL_MS = 5 * 60 * 1000;
const STREAM_WARMUP_MAX_ATTEMPTS = 20;
const STREAM_WARMUP_INTERVAL_MS = 500;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export class SumedangRegionService implements IRegionProvider {
  readonly regionCode = SUMEDANG_REGION_CODE;
  readonly regionName = SUMEDANG_REGION_NAME;
  readonly sourceUrl = SUMEDANG_SOURCE_PAGE_URL;

  private readonly activeStreams = new Map<string, ActiveStreamSession>();
  private readonly inFlightStreams = new Map<
    string,
    Promise<ActiveStreamSession>
  >();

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
          const pageSize = 100;
          let page = 1;
          let total = Infinity;
          const allItems: SumedangCameraItem[] = [];

          while (allItems.length < total) {
            const response = await axios.get<SumedangListResponse>(
              `${SUMEDANG_API_BASE_URL}/cameras`,
              {
                params: { page, page_size: pageSize },
                headers: SUMEDANG_API_HEADERS,
                timeout: getSettings().upstream.requestTimeoutMs,
              }
            );

            const data = response.data;
            if (!data || !Array.isArray(data.items)) {
              throw new BadGatewayError(
                "Unexpected response format from ATCS Sumedang cameras API"
              );
            }

            allItems.push(...data.items);
            total = typeof data.total === "number" ? data.total : allItems.length;

            if (data.items.length === 0 || data.items.length < pageSize) {
              break;
            }
            page += 1;
          }

          return allItems
            .map(mapSumedangCamera)
            .filter((camera) => Boolean(camera.id));
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Sumedang CCTV list: ${error?.message || "Unknown error"}`
          );
        }
      }
    );
  }

  private async fetchCameraDetail(slug: string): Promise<SumedangCameraDetail> {
    const response = await axios.get<SumedangCameraDetail>(
      `${SUMEDANG_API_BASE_URL}/cameras/${encodeURIComponent(slug)}`,
      {
        headers: SUMEDANG_API_HEADERS,
        timeout: getSettings().upstream.requestTimeoutMs,
      }
    );

    if (!response.data || !response.data.slug) {
      throw new BadGatewayError(
        `Unexpected detail response for Sumedang camera '${slug}'`
      );
    }

    return response.data;
  }

  private async waitForHlsPlaylistReady(
    playlistUrl: string,
    headers: Record<string, string>
  ): Promise<void> {
    for (let attempt = 0; attempt < STREAM_WARMUP_MAX_ATTEMPTS; attempt += 1) {
      const res = await axios.get<string>(playlistUrl, {
        headers,
        responseType: "text",
        timeout: 8000,
        validateStatus: () => true,
      });

      if (
        res.status === 200 &&
        typeof res.data === "string" &&
        res.data.includes("#EXTM3U")
      ) {
        // If master playlist, verify the first variant media playlist is also warmed up.
        const variantLine = res.data
          .split(/\r?\n/)
          .map((line) => line.trim())
          .find((line) => line && !line.startsWith("#"));

        if (!variantLine) {
          return;
        }

        const variantUrl = new URL(variantLine, playlistUrl).toString();
        const variantRes = await axios.get<string>(variantUrl, {
          headers,
          responseType: "text",
          timeout: 8000,
          validateStatus: () => true,
        });

        if (
          variantRes.status === 200 &&
          typeof variantRes.data === "string" &&
          variantRes.data.includes("#EXTINF")
        ) {
          return;
        }
      }

      await sleep(STREAM_WARMUP_INTERVAL_MS);
    }

    throw new BadGatewayError(
      `Sumedang HLS stream did not become ready in time (${playlistUrl})`
    );
  }

  private async resolvePlayableStream(
    camera: CctvCamera,
    forceNew = false
  ): Promise<ActiveStreamSession> {
    if (!forceNew) {
      const cached = this.activeStreams.get(camera.id);
      if (cached && Date.now() < cached.expiresAtMs) {
        return cached;
      }
    } else {
      this.activeStreams.delete(camera.id);
    }

    const inFlight = this.inFlightStreams.get(camera.id);
    if (inFlight && !forceNew) {
      return inFlight;
    }

    const promise = (async () => {
      try {
        const detail = await this.fetchCameraDetail(camera.id);

        if (detail.standby_playlist) {
          const standbyUrl = toAbsoluteSumedangUrl(detail.standby_playlist);
          const session: ActiveStreamSession = {
            streamUrl: standbyUrl,
            headers: SUMEDANG_STREAM_HEADERS,
            expiresAtMs: Date.now() + STANDBY_SESSION_TTL_MS,
          };
          this.activeStreams.set(camera.id, session);
          await cctvListCache.updateCamera(this.regionCode, {
            ...camera,
            streamUrl: standbyUrl,
          });
          return session;
        }

        const sessionRes = await axios.post<SumedangStreamSessionResponse>(
          `${SUMEDANG_API_BASE_URL}/cameras/${encodeURIComponent(camera.id)}/stream-sessions`,
          { protocol: "hls" },
          {
            headers: {
              ...SUMEDANG_API_HEADERS,
              "Content-Type": "application/json",
            },
            timeout: getSettings().upstream.requestTimeoutMs,
          }
        );

        const sessionData = sessionRes.data;
        if (!sessionData?.playback_url) {
          throw new BadGatewayError(
            `Failed to start Sumedang stream session for camera '${camera.id}'`
          );
        }

        const playbackUrl = toAbsoluteSumedangUrl(sessionData.playback_url);
        const cookieHeader = extractCookieHeader(
          sessionRes.headers["set-cookie"]
        );

        const streamHeaders: Record<string, string> = {
          ...SUMEDANG_STREAM_HEADERS,
          ...(cookieHeader ? { Cookie: cookieHeader } : {}),
        };

        await this.waitForHlsPlaylistReady(playbackUrl, streamHeaders);

        const parsedExpiry = Date.parse(sessionData.expires_at);
        const expiresAtMs = Number.isFinite(parsedExpiry)
          ? parsedExpiry - 30000
          : Date.now() + STANDBY_SESSION_TTL_MS;

        const session: ActiveStreamSession = {
          streamUrl: playbackUrl,
          headers: streamHeaders,
          expiresAtMs,
        };

        this.activeStreams.set(camera.id, session);
        return session;
      } catch (error: any) {
        if (error instanceof BadGatewayError) {
          throw error;
        }
        throw new BadGatewayError(
          `Failed to resolve Sumedang stream for '${camera.id}': ${error?.message || "Unknown error"}`
        );
      } finally {
        this.inFlightStreams.delete(camera.id);
      }
    })();

    this.inFlightStreams.set(camera.id, promise);
    return promise;
  }

  async getCameraById(cameraId: string): Promise<CctvCamera | null> {
    const cameras = await this.listCameras(false);
    let found = cameras.find((cam) => cam.id === cameraId);

    if (!found) {
      const refreshed = await this.listCameras(true);
      found = refreshed.find((cam) => cam.id === cameraId);
    }

    if (!found) {
      return null;
    }

    if (found.streamUrl) {
      return found;
    }

    try {
      const detail = await this.fetchCameraDetail(found.id);
      const standbyUrl = detail.standby_playlist
        ? toAbsoluteSumedangUrl(detail.standby_playlist)
        : "";
      const updatedCamera: CctvCamera = {
        ...found,
        streamUrl: standbyUrl,
        raw: {
          ...(found.raw || {}),
          ...(detail.camera_status
            ? { cameraStatus: detail.camera_status }
            : {}),
          streamMode: standbyUrl ? "standby" : "on-demand-session",
        },
      };

      if (standbyUrl) {
        await cctvListCache.updateCamera(this.regionCode, updatedCamera);
      }

      return updatedCamera;
    } catch {
      return found;
    }
  }

  private async withSessionRetry<T>(
    camera: CctvCamera,
    fn: (session: ActiveStreamSession) => Promise<T>
  ): Promise<T> {
    const session = await this.resolvePlayableStream(camera, false);
    try {
      return await fn(session);
    } catch (error) {
      this.activeStreams.delete(camera.id);
      const freshSession = await this.resolvePlayableStream(camera, true);
      return fn(freshSession);
    }
  }

  async captureScreenshot(
    camera: CctvCamera,
    options: ScreenshotOptions = {}
  ): Promise<MediaCaptureOutput> {
    return this.withSessionRetry(camera, (session) =>
      captureStreamScreenshot({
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
    return this.withSessionRetry(camera, (session) =>
      captureStreamClip({
        streamUrl: session.streamUrl,
        headers: session.headers,
        durationSeconds: options.durationSeconds,
        width: options.width,
      })
    );
  }
}
