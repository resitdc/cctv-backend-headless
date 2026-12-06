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
  SITUBONDO_API_HEADERS,
  SITUBONDO_PAGE_HEADERS,
  SITUBONDO_REGION_CODE,
  SITUBONDO_REGION_NAME,
  SITUBONDO_SOURCE_PAGE_URL,
  SITUBONDO_STREAM_API_BASE,
  SITUBONDO_STREAM_HEADERS,
} from "./situbondo.constants";
import { parseSitubondoCamerasFromHtml } from "./situbondo.helpers";
import { SitubondoStreamTokenResponse } from "./situbondo.types";

interface CachedSitubondoStream {
  variantUrl: string;
  headers: Record<string, string>;
  expiresAtMs: number;
}

interface ParsedFmp4Segment {
  url: string;
  duration: number;
}

interface ParsedFmp4Playlist {
  initUrl: string | null;
  segments: ParsedFmp4Segment[];
  independentPartUrls: string[];
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const mergeCookies = (
  jar: Map<string, string>,
  setCookieHeaders?: string[] | string
): void => {
  if (!setCookieHeaders) return;
  const list = Array.isArray(setCookieHeaders)
    ? setCookieHeaders
    : [setCookieHeaders];
  for (const entry of list) {
    const first = entry.split(";")[0]?.trim();
    if (!first) continue;
    const eq = first.indexOf("=");
    if (eq > 0) {
      jar.set(first.slice(0, eq).trim(), first.slice(eq + 1).trim());
    }
  }
};

const formatCookies = (jar: Map<string, string>): string => {
  return Array.from(jar.entries())
    .map(([k, v]) => `${k}=${v}`)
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

export class SitubondoRegionService implements IRegionProvider {
  readonly regionCode = SITUBONDO_REGION_CODE;
  readonly regionName = SITUBONDO_REGION_NAME;
  readonly sourceUrl = SITUBONDO_SOURCE_PAGE_URL;

  private readonly streamCache = new Map<string, CachedSitubondoStream>();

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
          const response = await axios.get<string>(SITUBONDO_SOURCE_PAGE_URL, {
            headers: SITUBONDO_PAGE_HEADERS,
            responseType: "text",
            timeout: getSettings().upstream.requestTimeoutMs,
          });

          const cameras = parseSitubondoCamerasFromHtml(
            String(response.data ?? "")
          );
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on Kabupaten Situbondo CCTV page"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Situbondo CCTV list: ${error?.message || "Unknown error"}`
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

  private async resolveStreamSession(
    camera: CctvCamera,
    forceRefresh = false
  ): Promise<CachedSitubondoStream> {
    if (!forceRefresh) {
      const cached = this.streamCache.get(camera.id);
      if (cached && Date.now() < cached.expiresAtMs) {
        return cached;
      }
    }

    const timeout = getSettings().upstream.requestTimeoutMs;
    const tokenRes = await axios.get<SitubondoStreamTokenResponse>(
      `${SITUBONDO_STREAM_API_BASE}/${encodeURIComponent(camera.name)}`,
      {
        headers: SITUBONDO_API_HEADERS,
        timeout,
      }
    );

    const rawUrl = tokenRes.data?.url?.trim();
    if (!rawUrl || !/^https?:\/\//i.test(rawUrl)) {
      throw new BadGatewayError(
        `Failed to resolve Kabupaten Situbondo stream token for '${camera.name}'`
      );
    }

    const jar = new Map<string, string>();
    const probe1 = await axios.get<string>(rawUrl, {
      headers: SITUBONDO_STREAM_HEADERS,
      maxRedirects: 0,
      responseType: "text",
      timeout,
      validateStatus: () => true,
    });
    mergeCookies(jar, probe1.headers["set-cookie"]);

    const masterUrl =
      probe1.status >= 300 &&
      probe1.status < 400 &&
      probe1.headers["location"]
        ? new URL(probe1.headers["location"], rawUrl).toString()
        : rawUrl;

    const masterRes =
      probe1.status === 200 && String(probe1.data).includes("#EXTM3U")
        ? probe1
        : await axios.get<string>(masterUrl, {
            headers: {
              ...SITUBONDO_STREAM_HEADERS,
              ...(jar.size > 0 ? { Cookie: formatCookies(jar) } : {}),
            },
            maxRedirects: 0,
            responseType: "text",
            timeout,
            validateStatus: () => true,
          });
    mergeCookies(jar, masterRes.headers["set-cookie"]);

    if (
      masterRes.status !== 200 ||
      !String(masterRes.data).includes("#EXTM3U")
    ) {
      throw new BadGatewayError(
        `Situbondo HLS master playlist unavailable (HTTP ${masterRes.status})`
      );
    }

    const variantLine = String(masterRes.data)
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line && !line.startsWith("#"));

    const variantUrl = variantLine
      ? new URL(variantLine, masterUrl).toString()
      : masterUrl;

    const ttlSeconds = Math.max(
      60,
      (Number(tokenRes.data?.expires_in) || 3600) - 120
    );
    const session: CachedSitubondoStream = {
      variantUrl,
      headers: {
        ...SITUBONDO_STREAM_HEADERS,
        ...(jar.size > 0 ? { Cookie: formatCookies(jar) } : {}),
      },
      expiresAtMs: Date.now() + ttlSeconds * 1000,
    };

    this.streamCache.set(camera.id, session);
    return session;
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
        `Failed to fetch Situbondo LL-HLS media segment (HTTP ${res.status})`
      );
    }
    return Buffer.from(res.data);
  }

  private async fetchFmp4Buffer(
    session: CachedSitubondoStream,
    targetDurationSeconds: number
  ): Promise<Buffer> {
    const deadline = Date.now() + getSettings().capture.timeoutMs - 4000;
    let initBuffer: Buffer | null = null;
    const downloadedUrls = new Set<string>();
    const segmentBuffers: Buffer[] = [];
    let collectedSeconds = 0;

    while (Date.now() < deadline) {
      const playlistRes = await axios.get<string>(session.variantUrl, {
        headers: session.headers,
        responseType: "text",
        timeout: getSettings().upstream.requestTimeoutMs,
        validateStatus: () => true,
      });

      if (
        playlistRes.status !== 200 ||
        !String(playlistRes.data).includes("#EXTM3U")
      ) {
        throw new BadGatewayError(
          `Situbondo LL-HLS variant playlist unavailable (HTTP ${playlistRes.status})`
        );
      }

      const parsed = parseFmp4MediaPlaylist(
        String(playlistRes.data),
        session.variantUrl
      );

      if (!initBuffer && parsed.initUrl) {
        initBuffer = await this.fetchBinary(parsed.initUrl, session.headers);
      }

      // Screenshot fast path: if we already have an init segment and at least one real segment or independent part.
      if (targetDurationSeconds <= 1 && initBuffer) {
        if (parsed.segments.length > 0) {
          const latestSeg = parsed.segments[parsed.segments.length - 1];
          const segBuf = await this.fetchBinary(latestSeg.url, session.headers);
          return Buffer.concat([initBuffer, segBuf]);
        }
        if (parsed.independentPartUrls.length > 0) {
          const latestPart =
            parsed.independentPartUrls[parsed.independentPartUrls.length - 1];
          const partBuf = await this.fetchBinary(latestPart, session.headers);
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
          const buf = await this.fetchBinary(seg.url, session.headers);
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
      "Situbondo LL-HLS stream did not yield live media segments in time"
    );
  }

  private async withSessionRetry<T>(
    camera: CctvCamera,
    fn: (session: CachedSitubondoStream) => Promise<T>
  ): Promise<T> {
    const session = await this.resolveStreamSession(camera, false);
    try {
      return await fn(session);
    } catch {
      this.streamCache.delete(camera.id);
      const freshSession = await this.resolveStreamSession(camera, true);
      return fn(freshSession);
    }
  }

  async captureScreenshot(
    camera: CctvCamera,
    options: ScreenshotOptions = {}
  ): Promise<MediaCaptureOutput> {
    return this.withSessionRetry(camera, async (session) => {
      const fmp4Buffer = await this.fetchFmp4Buffer(session, 0.5);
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

    return this.withSessionRetry(camera, async (session) => {
      const fmp4Buffer = await this.fetchFmp4Buffer(session, durationSeconds);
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
