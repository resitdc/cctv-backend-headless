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
  KARANGANYAR_API_HEADERS,
  KARANGANYAR_API_URL,
  KARANGANYAR_PAGE_HEADERS,
  KARANGANYAR_REGION_CODE,
  KARANGANYAR_REGION_NAME,
  KARANGANYAR_SOURCE_PAGE_URL,
  KARANGANYAR_STREAM_HEADERS,
} from "./karanganyar.constants";
import { mapKaranganyarCameras } from "./karanganyar.helpers";
import { KaranganyarCctvItem } from "./karanganyar.types";

interface ParsedFmp4Segment {
  url: string;
  duration: number;
}

interface ParsedFmp4Playlist {
  initUrl: string | null;
  segments: ParsedFmp4Segment[];
  independentPartUrls: string[];
}

const COOKIE_TTL_MS = 20 * 60 * 1000;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const extractCookieHeader = (setCookieHeaders?: string[] | string): string => {
  if (!setCookieHeaders) return "";
  const list = Array.isArray(setCookieHeaders)
    ? setCookieHeaders
    : [setCookieHeaders];
  return list
    .map((entry) => entry.split(";")[0]?.trim())
    .filter(Boolean)
    .join("; ");
};

const parseFmp4MediaPlaylist = (
  playlistText: string,
  playlistUrl: string
): ParsedFmp4Playlist => {
  const lines = playlistText.split(/\r?\n/).map((line) => line.trim());
  let initUrl: string | null = null;
  const segments: ParsedFmp4Segment[] = [];
  const independentPartUrls: string[] = [];

  let pendingDuration = 2;
  let nextIsGap = false;

  for (const line of lines) {
    if (!line) continue;

    if (line.startsWith("#EXT-X-MAP:")) {
      const uriMatch = line.match(/URI="([^"]+)"/i);
      if (uriMatch?.[1]) {
        initUrl = new URL(uriMatch[1], playlistUrl).toString();
      }
      continue;
    }

    if (line.startsWith("#EXT-X-PART:")) {
      const uriMatch = line.match(/URI="([^"]+)"/i);
      if (uriMatch?.[1] && /INDEPENDENT=YES/i.test(line)) {
        independentPartUrls.push(new URL(uriMatch[1], playlistUrl).toString());
      }
      continue;
    }

    if (line === "#EXT-X-GAP") {
      nextIsGap = true;
      continue;
    }

    if (line.startsWith("#EXTINF:")) {
      const value = Number(line.slice(8).split(",")[0]?.trim());
      if (Number.isFinite(value) && value > 0) {
        pendingDuration = value;
      }
      continue;
    }

    if (line.startsWith("#")) continue;

    if (!nextIsGap && !/(^|\/)gap\.mp4(\?|$)/i.test(line)) {
      segments.push({
        url: new URL(line, playlistUrl).toString(),
        duration: pendingDuration,
      });
    }
    nextIsGap = false;
    pendingDuration = 2;
  }

  return { initUrl, segments, independentPartUrls };
};

export class KaranganyarRegionService implements IRegionProvider {
  readonly regionCode = KARANGANYAR_REGION_CODE;
  readonly regionName = KARANGANYAR_REGION_NAME;
  readonly sourceUrl = KARANGANYAR_SOURCE_PAGE_URL;

  private portalCookie = "";
  private cookieExpiresAtMs = 0;

  getRegionInfo(): RegionInfo {
    return {
      code: this.regionCode,
      name: this.regionName,
      sourceUrl: this.sourceUrl,
    };
  }

  private async ensurePortalCookie(forceRefresh = false): Promise<string> {
    if (
      !forceRefresh &&
      this.portalCookie &&
      Date.now() < this.cookieExpiresAtMs
    ) {
      return this.portalCookie;
    }

    const res = await axios.get<string>(KARANGANYAR_SOURCE_PAGE_URL, {
      headers: KARANGANYAR_PAGE_HEADERS,
      responseType: "text",
      timeout: getSettings().upstream.requestTimeoutMs,
    });

    const cookie = extractCookieHeader(res.headers["set-cookie"]);
    if (!cookie) {
      throw new BadGatewayError(
        "Kabupaten Karanganyar portal did not issue kra_portal_pass cookie"
      );
    }

    this.portalCookie = cookie;
    this.cookieExpiresAtMs = Date.now() + COOKIE_TTL_MS;
    return cookie;
  }

  async listCameras(forceRefresh = false): Promise<CctvCamera[]> {
    return cctvListCache.getOrLoad(
      this.regionCode,
      forceRefresh,
      async () => {
        try {
          const cookie = await this.ensurePortalCookie(forceRefresh);
          const response = await axios.get<
            KaranganyarCctvItem[] | { data?: KaranganyarCctvItem[] }
          >(KARANGANYAR_API_URL, {
            headers: {
              ...KARANGANYAR_API_HEADERS,
              Cookie: cookie,
            },
            timeout: getSettings().upstream.requestTimeoutMs,
          });

          const rawItems = Array.isArray(response.data)
            ? response.data
            : Array.isArray(response.data?.data)
              ? response.data.data
              : [];

          const cameras = mapKaranganyarCameras(rawItems);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on Kabupaten Karanganyar API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Karanganyar CCTV list: ${error?.message || "Unknown error"}`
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

  private async fetchBinary(
    url: string,
    headers: Record<string, string>
  ): Promise<Buffer> {
    const res = await axios.get<ArrayBuffer>(url, {
      headers,
      responseType: "arraybuffer",
      timeout: getSettings().upstream.requestTimeoutMs,
      validateStatus: () => true,
    });
    if (res.status !== 200 || !res.data || res.data.byteLength === 0) {
      throw new BadGatewayError(
        `Failed to fetch Karanganyar LL-HLS media segment (HTTP ${res.status})`
      );
    }
    return Buffer.from(res.data);
  }

  private async fetchFmp4Buffer(
    streamUrl: string,
    cookie: string,
    targetDurationSeconds: number
  ): Promise<Buffer> {
    const headers: Record<string, string> = {
      ...KARANGANYAR_STREAM_HEADERS,
      Cookie: cookie,
    };
    const timeout = getSettings().upstream.requestTimeoutMs;
    const deadline = Date.now() + Math.max(5000, getSettings().capture.timeoutMs - 4000);

    const masterRes = await axios.get<string>(streamUrl, {
      headers,
      responseType: "text",
      timeout,
      validateStatus: () => true,
    });

    if (
      masterRes.status !== 200 ||
      !String(masterRes.data).includes("#EXTM3U")
    ) {
      throw new BadGatewayError(
        `Karanganyar HLS master playlist unavailable (HTTP ${masterRes.status})`
      );
    }

    const masterBody = String(masterRes.data);
    let variantUrl = streamUrl;
    if (masterBody.includes("#EXT-X-STREAM-INF")) {
      const variantLine = masterBody
        .split(/\r?\n/)
        .map((line) => line.trim())
        .find((line) => line && !line.startsWith("#"));
      if (variantLine) {
        variantUrl = new URL(variantLine, streamUrl).toString();
      }
    }

    let initBuffer: Buffer | null = null;
    const downloadedUrls = new Set<string>();
    const segmentBuffers: Buffer[] = [];
    let collectedSeconds = 0;

    while (Date.now() < deadline) {
      const playlistRes = await axios.get<string>(variantUrl, {
        headers,
        responseType: "text",
        timeout,
        validateStatus: () => true,
      });

      if (
        playlistRes.status !== 200 ||
        !String(playlistRes.data).includes("#EXTM3U")
      ) {
        throw new BadGatewayError(
          `Karanganyar LL-HLS variant playlist unavailable (HTTP ${playlistRes.status})`
        );
      }

      const parsed = parseFmp4MediaPlaylist(
        String(playlistRes.data),
        variantUrl
      );

      if (!initBuffer && parsed.initUrl) {
        initBuffer = await this.fetchBinary(parsed.initUrl, headers);
      }

      if (targetDurationSeconds <= 1 && initBuffer) {
        if (parsed.segments.length > 0) {
          const latestSeg = parsed.segments[parsed.segments.length - 1];
          const segBuf = await this.fetchBinary(latestSeg.url, headers);
          return Buffer.concat([initBuffer, segBuf]);
        }
        if (parsed.independentPartUrls.length > 0) {
          const latestPart =
            parsed.independentPartUrls[parsed.independentPartUrls.length - 1];
          const partBuf = await this.fetchBinary(latestPart, headers);
          return Buffer.concat([initBuffer, partBuf]);
        }
      }

      if (initBuffer && parsed.segments.length > 0) {
        let selected: ParsedFmp4Segment[];
        if (segmentBuffers.length === 0) {
          selected = [];
          let acc = 0;
          for (let i = parsed.segments.length - 1; i >= 0; i--) {
            selected.unshift(parsed.segments[i]);
            acc += parsed.segments[i].duration;
            if (acc >= targetDurationSeconds + 1) break;
          }
        } else {
          selected = parsed.segments.filter(
            (seg) => !downloadedUrls.has(seg.url)
          );
        }

        for (const seg of selected) {
          if (downloadedUrls.has(seg.url)) continue;
          const buf = await this.fetchBinary(seg.url, headers);
          downloadedUrls.add(seg.url);
          segmentBuffers.push(buf);
          collectedSeconds += seg.duration;
          if (collectedSeconds >= targetDurationSeconds + 0.5) break;
        }

        if (collectedSeconds >= targetDurationSeconds) {
          return Buffer.concat([initBuffer, ...segmentBuffers]);
        }
      }

      await sleep(800);
    }

    if (initBuffer && segmentBuffers.length > 0) {
      return Buffer.concat([initBuffer, ...segmentBuffers]);
    }

    throw new BadGatewayError(
      "Karanganyar LL-HLS stream did not yield live media segments in time"
    );
  }

  private async withCookieRetry<T>(
    fn: (cookie: string) => Promise<T>
  ): Promise<T> {
    const cookie = await this.ensurePortalCookie(false);
    try {
      return await fn(cookie);
    } catch {
      const freshCookie = await this.ensurePortalCookie(true);
      return fn(freshCookie);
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

    return this.withCookieRetry(async (cookie) => {
      const fmp4Buffer = await this.fetchFmp4Buffer(
        camera.streamUrl,
        cookie,
        0.5
      );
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
    if (!camera.streamUrl) {
      throw new BadRequestError(
        `Camera ${camera.id} does not have a valid stream URL`
      );
    }

    const durationSeconds =
      options.durationSeconds ?? getSettings().capture.defaultClipDurationSeconds;

    return this.withCookieRetry(async (cookie) => {
      const fmp4Buffer = await this.fetchFmp4Buffer(
        camera.streamUrl,
        cookie,
        durationSeconds
      );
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
