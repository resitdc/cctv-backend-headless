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
  captureBufferedClip,
  captureBufferedScreenshot,
} from "@utils/mediaCapture";
import { IRegionProvider } from "../base/RegionProvider.interface";
import {
  MALANG_API_HEADERS,
  MALANG_API_URL,
  MALANG_BOOTSTRAP_URL,
  MALANG_PAGE_HEADERS,
  MALANG_REGION_CODE,
  MALANG_REGION_NAME,
  MALANG_SOURCE_PAGE_URL,
  MALANG_STREAM_HEADERS,
} from "./malang.constants";
import {
  formatCookieJar,
  mapMalangCameras,
  mergeSetCookies,
} from "./malang.helpers";
import { MalangCamerasResponse } from "./malang.types";

const SESSION_TTL_MS = 45 * 60 * 1000;

interface CachedCookieSession {
  cookieHeader: string;
  expiresAtMs: number;
}

interface ParsedHlsSegment {
  url: string;
  duration: number;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const parseMediaPlaylist = (
  playlistText: string,
  playlistUrl: string
): ParsedHlsSegment[] => {
  const lines = playlistText.split(/\r?\n/).map((line) => line.trim());
  const segments: ParsedHlsSegment[] = [];
  let pendingDuration = 2;

  for (const line of lines) {
    if (!line) continue;
    if (line.startsWith("#EXTINF:")) {
      const value = Number(line.slice(8).split(",")[0]?.trim());
      if (Number.isFinite(value) && value > 0) {
        pendingDuration = value;
      }
      continue;
    }
    if (line.startsWith("#")) continue;

    segments.push({
      url: new URL(line, playlistUrl).toString(),
      duration: pendingDuration,
    });
    pendingDuration = 2;
  }

  return segments;
};

export class MalangRegionService implements IRegionProvider {
  readonly regionCode = MALANG_REGION_CODE;
  readonly regionName = MALANG_REGION_NAME;
  readonly sourceUrl = MALANG_SOURCE_PAGE_URL;

  private sessionCache: CachedCookieSession | null = null;
  private inFlightSession: Promise<string> | null = null;

  getRegionInfo(): RegionInfo {
    return {
      code: this.regionCode,
      name: this.regionName,
      sourceUrl: this.sourceUrl,
    };
  }

  private async getSessionCookieHeader(forceRefresh = false): Promise<string> {
    if (
      !forceRefresh &&
      this.sessionCache &&
      Date.now() < this.sessionCache.expiresAtMs
    ) {
      return this.sessionCache.cookieHeader;
    }

    if (!forceRefresh && this.inFlightSession) {
      return this.inFlightSession;
    }

    const promise = (async () => {
      const timeout = getSettings().upstream.requestTimeoutMs;
      const jar = new Map<string, string>();

      const bootstrapRes = await axios.get<string>(MALANG_BOOTSTRAP_URL, {
        headers: MALANG_PAGE_HEADERS,
        maxRedirects: 0,
        responseType: "text",
        timeout,
        validateStatus: () => true,
      });

      mergeSetCookies(jar, bootstrapRes.headers["set-cookie"]);

      const location = bootstrapRes.headers["location"];
      if (
        location &&
        bootstrapRes.status >= 300 &&
        bootstrapRes.status < 400
      ) {
        const nextUrl = new URL(location, MALANG_BOOTSTRAP_URL).toString();
        const followRes = await axios.get<string>(nextUrl, {
          headers: {
            ...MALANG_PAGE_HEADERS,
            ...(jar.size > 0 ? { Cookie: formatCookieJar(jar) } : {}),
          },
          maxRedirects: 0,
          responseType: "text",
          timeout,
          validateStatus: () => true,
        });
        mergeSetCookies(jar, followRes.headers["set-cookie"]);
      }

      const cookieHeader = formatCookieJar(jar);
      if (!cookieHeader) {
        throw new BadGatewayError(
          "Failed to obtain session cookies from Kota Malang CCTV gateway"
        );
      }

      this.sessionCache = {
        cookieHeader,
        expiresAtMs: Date.now() + SESSION_TTL_MS,
      };
      return cookieHeader;
    })();

    this.inFlightSession = promise;
    try {
      return await promise;
    } finally {
      if (this.inFlightSession === promise) {
        this.inFlightSession = null;
      }
    }
  }

  private async fetchCameraListWithCookie(
    cookieHeader: string
  ): Promise<MalangCamerasResponse> {
    const boundary = "----MalangCctvFormBoundary7MA4YWxkTrZu0gW";
    const body =
      `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="m_kecamatan_id"\r\n\r\n` +
      `99\r\n` +
      `--${boundary}--\r\n`;

    const response = await axios.post<string | MalangCamerasResponse>(
      MALANG_API_URL,
      body,
      {
        headers: {
          ...MALANG_API_HEADERS,
          Cookie: cookieHeader,
          "Content-Type": `multipart/form-data; boundary=${boundary}`,
        },
        responseType: "text",
        timeout: getSettings().upstream.requestTimeoutMs,
      }
    );

    const parsed: MalangCamerasResponse =
      typeof response.data === "string"
        ? JSON.parse(response.data)
        : response.data;
    return parsed;
  }

  async listCameras(forceRefresh = false): Promise<CctvCamera[]> {
    return cctvListCache.getOrLoad(
      this.regionCode,
      forceRefresh,
      async () => {
        try {
          let cookieHeader = await this.getSessionCookieHeader(false);
          let payload = await this.fetchCameraListWithCookie(cookieHeader);

          if (!payload?.msg_main?.status) {
            cookieHeader = await this.getSessionCookieHeader(true);
            payload = await this.fetchCameraListWithCookie(cookieHeader);
          }

          const listData = payload?.msg_detail?.list_data;
          if (!payload?.msg_main?.status || !Array.isArray(listData)) {
            throw new BadGatewayError(
              `Unexpected response from Kota Malang CCTV API: ${payload?.msg_main?.msg || "Unknown error"}`
            );
          }

          const cameras = mapMalangCameras(listData);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras returned by Kota Malang CCTV API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kota Malang CCTV list: ${error?.message || "Unknown error"}`
          );
        }
      }
    );
  }

  async getCameraById(cameraId: string): Promise<CctvCamera | null> {
    const cameras = await this.listCameras(false);
    const found = cameras.find(
      (cam) => cam.id === cameraId || cam.raw?.streamId === cameraId
    );
    if (found) {
      return found;
    }

    const refreshed = await this.listCameras(true);
    return (
      refreshed.find(
        (cam) => cam.id === cameraId || cam.raw?.streamId === cameraId
      ) || null
    );
  }

  private async fetchPlaylistSegments(
    playlistUrl: string,
    headers: Record<string, string>
  ): Promise<ParsedHlsSegment[]> {
    const res = await axios.get<string>(playlistUrl, {
      headers,
      responseType: "text",
      timeout: getSettings().upstream.requestTimeoutMs,
      validateStatus: () => true,
    });

    if (res.status !== 200 || !String(res.data).includes("#EXTM3U")) {
      throw new BadGatewayError(
        `Kota Malang HLS playlist unavailable (HTTP ${res.status})`
      );
    }

    const segments = parseMediaPlaylist(String(res.data), playlistUrl);
    if (segments.length === 0) {
      throw new BadGatewayError("Kota Malang HLS playlist returned no segments");
    }

    return segments;
  }

  private async fetchSegmentBuffer(
    segmentUrl: string,
    headers: Record<string, string>
  ): Promise<Buffer> {
    const res = await axios.get<ArrayBuffer>(segmentUrl, {
      headers,
      responseType: "arraybuffer",
      timeout: getSettings().upstream.requestTimeoutMs,
      validateStatus: () => true,
    });

    if (res.status !== 200 || !res.data || res.data.byteLength === 0) {
      throw new BadGatewayError(
        `Failed to fetch Kota Malang HLS segment (HTTP ${res.status})`
      );
    }

    return Buffer.from(res.data);
  }

  /**
   * Fetches HLS segments using Node's HTTP client so the exact same IP stack and
   * IP-bound gateway cookies (`nancy_auth_v1c`) used during bootstrap are preserved.
   */
  private async fetchMpegTsBuffer(
    playlistUrl: string,
    headers: Record<string, string>,
    targetDurationSeconds: number
  ): Promise<Buffer> {
    const deadline = Date.now() + getSettings().capture.timeoutMs - 4000;
    const downloadedUrls = new Set<string>();
    const chunks: Buffer[] = [];
    let collectedSeconds = 0;

    while (collectedSeconds < targetDurationSeconds) {
      const segments = await this.fetchPlaylistSegments(playlistUrl, headers);

      let selected: ParsedHlsSegment[];
      if (chunks.length === 0) {
        if (targetDurationSeconds <= 1) {
          selected = [segments[segments.length - 1]];
        } else {
          // Pick trailing segments from the rolling window to cover the target clip length.
          selected = [];
          let acc = 0;
          for (let i = segments.length - 1; i >= 0; i--) {
            selected.unshift(segments[i]);
            acc += segments[i].duration;
            if (acc >= targetDurationSeconds + 1) break;
          }
        }
      } else {
        selected = segments.filter((seg) => !downloadedUrls.has(seg.url));
      }

      for (const seg of selected) {
        if (downloadedUrls.has(seg.url)) continue;
        const buf = await this.fetchSegmentBuffer(seg.url, headers);
        downloadedUrls.add(seg.url);
        chunks.push(buf);
        collectedSeconds += seg.duration;
        if (collectedSeconds >= targetDurationSeconds + 0.5) {
          break;
        }
      }

      if (collectedSeconds >= targetDurationSeconds || Date.now() >= deadline) {
        break;
      }
      await sleep(1200);
    }

    if (chunks.length === 0) {
      throw new BadGatewayError("No MPEG-TS segments fetched for Kota Malang");
    }

    return Buffer.concat(chunks);
  }

  private async withSessionRetry<T>(
    fn: (headers: Record<string, string>) => Promise<T>
  ): Promise<T> {
    const cookieHeader = await this.getSessionCookieHeader(false);
    try {
      return await fn({
        ...MALANG_STREAM_HEADERS,
        Cookie: cookieHeader,
      });
    } catch {
      const freshCookie = await this.getSessionCookieHeader(true);
      return fn({
        ...MALANG_STREAM_HEADERS,
        Cookie: freshCookie,
      });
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

    return this.withSessionRetry(async (headers) => {
      const tsBuffer = await this.fetchMpegTsBuffer(camera.streamUrl, headers, 0.5);
      return captureBufferedScreenshot({
        inputBuffer: tsBuffer,
        inputExtension: "ts",
        inputFormat: "mpegts",
        format: options.format,
        width: options.width,
      });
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

    const durationSeconds =
      options.durationSeconds ?? getSettings().capture.defaultClipDurationSeconds;

    return this.withSessionRetry(async (headers) => {
      const tsBuffer = await this.fetchMpegTsBuffer(
        camera.streamUrl,
        headers,
        durationSeconds
      );
      return captureBufferedClip({
        inputBuffer: tsBuffer,
        inputExtension: "ts",
        inputFormat: "mpegts",
        durationSeconds,
        width: options.width,
      });
    });
  }
}
