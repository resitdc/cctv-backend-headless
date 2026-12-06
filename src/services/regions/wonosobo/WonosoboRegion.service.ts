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
  WONOSOBO_API_HEADERS,
  WONOSOBO_API_URL,
  WONOSOBO_ORIGIN_URL,
  WONOSOBO_REGION_CODE,
  WONOSOBO_REGION_NAME,
  WONOSOBO_SOURCE_PAGE_URL,
  WONOSOBO_STREAM_HEADERS,
} from "./wonosobo.constants";
import {
  appendWonosoboToken,
  extractRestreamerChannelId,
  extractTokenExpiryMs,
  extractTokenFromPlayerUrl,
  mapWonosoboCameras,
} from "./wonosobo.helpers";
import { WonosoboCctvApiResponse, WonosoboCctvItem } from "./wonosobo.types";

interface CachedWonosoboToken {
  playerUrl: string;
  token: string;
  expiresAtMs: number;
}

interface CachedWonosoboStream {
  masterUrl: string;
  token: string;
  expiresAtMs: number;
}

interface ParsedTsSegment {
  url: string;
  duration: number;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const parseTokenizedTsPlaylist = (
  playlistText: string,
  playlistUrl: string,
  token: string
): ParsedTsSegment[] => {
  const lines = playlistText.split(/\r?\n/).map((line) => line.trim());
  const segments: ParsedTsSegment[] = [];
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
      url: appendWonosoboToken(line, playlistUrl, token),
      duration: pendingDuration,
    });
    pendingDuration = 2;
  }

  return segments;
};

export class WonosoboRegionService implements IRegionProvider {
  readonly regionCode = WONOSOBO_REGION_CODE;
  readonly regionName = WONOSOBO_REGION_NAME;
  readonly sourceUrl = WONOSOBO_SOURCE_PAGE_URL;

  private readonly tokenCache = new Map<string, CachedWonosoboToken>();
  private readonly streamCache = new Map<string, CachedWonosoboStream>();

  getRegionInfo(): RegionInfo {
    return {
      code: this.regionCode,
      name: this.regionName,
      sourceUrl: this.sourceUrl,
    };
  }

  private async fetchRawCatalogItems(): Promise<WonosoboCctvItem[]> {
    const items: WonosoboCctvItem[] = [];
    const timeout = getSettings().upstream.requestTimeoutMs;
    let page = 1;
    let lastPage = 1;

    do {
      const res = await axios.get<WonosoboCctvApiResponse>(WONOSOBO_API_URL, {
        params: { page, per_page: 100 },
        headers: WONOSOBO_API_HEADERS,
        timeout,
      });

      const pageItems = Array.isArray(res.data?.data) ? res.data.data : [];
      items.push(...pageItems);

      for (const item of pageItems) {
        const id = String(item.id ?? "").trim();
        const playerUrl = String(item.stream_url ?? "").trim();
        if (!id || !playerUrl) continue;
        const token = extractTokenFromPlayerUrl(playerUrl);
        if (!token) continue;
        this.tokenCache.set(id, {
          playerUrl,
          token,
          expiresAtMs: extractTokenExpiryMs(token),
        });
      }

      const reportedLastPage = Number(res.data?.meta?.last_page ?? 1);
      lastPage =
        Number.isFinite(reportedLastPage) && reportedLastPage > 0
          ? Math.min(reportedLastPage, 20)
          : 1;
      page += 1;
    } while (page <= lastPage);

    return items;
  }

  async listCameras(forceRefresh = false): Promise<CctvCamera[]> {
    return cctvListCache.getOrLoad(
      this.regionCode,
      forceRefresh,
      async () => {
        try {
          const rawItems = await this.fetchRawCatalogItems();
          const cameras = mapWonosoboCameras(rawItems);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No active CCTV cameras found on Kabupaten Wonosobo API"
            );
          }
          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Wonosobo CCTV list: ${error?.message || "Unknown error"}`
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
  ): Promise<CachedWonosoboStream> {
    if (!forceRefresh) {
      const cached = this.streamCache.get(camera.id);
      if (cached && Date.now() < cached.expiresAtMs) {
        return cached;
      }
    }

    let tokenEntry = !forceRefresh ? this.tokenCache.get(camera.id) : undefined;
    if (!tokenEntry || Date.now() >= tokenEntry.expiresAtMs) {
      await this.fetchRawCatalogItems();
      tokenEntry = this.tokenCache.get(camera.id);
    }

    if (!tokenEntry) {
      throw new BadGatewayError(
        `Unable to obtain live stream token for Kabupaten Wonosobo camera '${camera.id}'`
      );
    }

    const playerRes = await axios.get<string>(tokenEntry.playerUrl, {
      headers: WONOSOBO_STREAM_HEADERS,
      responseType: "text",
      timeout: getSettings().upstream.requestTimeoutMs,
      validateStatus: () => true,
    });

    if (playerRes.status !== 200) {
      throw new BadGatewayError(
        `Wonosobo player page unavailable for camera '${camera.id}' (HTTP ${playerRes.status})`
      );
    }

    const channelId = extractRestreamerChannelId(String(playerRes.data ?? ""));
    if (!channelId) {
      throw new BadGatewayError(
        `Could not resolve Restreamer channel ID for Kabupaten Wonosobo camera '${camera.id}'`
      );
    }

    const masterUrl = `${WONOSOBO_ORIGIN_URL}/api/streams/${encodeURIComponent(
      camera.id
    )}/memfs/${channelId}.m3u8?token=${encodeURIComponent(tokenEntry.token)}`;

    const session: CachedWonosoboStream = {
      masterUrl,
      token: tokenEntry.token,
      expiresAtMs: tokenEntry.expiresAtMs,
    };

    this.streamCache.set(camera.id, session);
    return session;
  }

  private async fetchTokenizedHlsBuffer(
    session: CachedWonosoboStream,
    targetDurationSeconds: number
  ): Promise<Buffer> {
    const timeoutMs = getSettings().capture.timeoutMs;
    const requestTimeout = Math.min(
      timeoutMs,
      getSettings().upstream.requestTimeoutMs
    );
    const deadline = Date.now() + Math.max(4000, timeoutMs - 4000);
    const downloadedUrls = new Set<string>();
    const chunks: Buffer[] = [];
    let collectedSeconds = 0;
    let mediaPlaylistUrl = session.masterUrl;

    while (collectedSeconds < targetDurationSeconds) {
      const playlistRes = await axios.get<string>(mediaPlaylistUrl, {
        headers: WONOSOBO_STREAM_HEADERS,
        responseType: "text",
        timeout: requestTimeout,
        validateStatus: () => true,
      });

      if (
        playlistRes.status !== 200 ||
        !String(playlistRes.data).includes("#EXTM3U")
      ) {
        throw new BadGatewayError(
          `Wonosobo HLS playlist unavailable (HTTP ${playlistRes.status})`
        );
      }

      const body = String(playlistRes.data);
      if (body.includes("#EXT-X-STREAM-INF")) {
        const variantLine = body
          .split(/\r?\n/)
          .map((line) => line.trim())
          .find((line) => line && !line.startsWith("#"));
        if (variantLine) {
          mediaPlaylistUrl = appendWonosoboToken(
            variantLine,
            mediaPlaylistUrl,
            session.token
          );
          continue;
        }
      }

      const segments = parseTokenizedTsPlaylist(
        body,
        mediaPlaylistUrl,
        session.token
      );
      if (segments.length === 0) {
        throw new BadGatewayError("Wonosobo HLS playlist returned no segments");
      }

      let selected: ParsedTsSegment[];
      if (chunks.length === 0) {
        if (targetDurationSeconds <= 1) {
          selected = [segments[segments.length - 1]];
        } else {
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
        const segRes = await axios.get<ArrayBuffer>(seg.url, {
          headers: WONOSOBO_STREAM_HEADERS,
          responseType: "arraybuffer",
          timeout: requestTimeout,
          validateStatus: () => true,
        });
        if (
          segRes.status !== 200 ||
          !segRes.data ||
          segRes.data.byteLength === 0
        ) {
          throw new BadGatewayError(
            `Failed to fetch Wonosobo HLS segment (HTTP ${segRes.status})`
          );
        }
        downloadedUrls.add(seg.url);
        chunks.push(Buffer.from(segRes.data));
        collectedSeconds += seg.duration;
        if (collectedSeconds >= targetDurationSeconds + 0.5) break;
      }

      if (collectedSeconds >= targetDurationSeconds || Date.now() >= deadline) {
        break;
      }
      await sleep(1200);
    }

    if (chunks.length === 0) {
      throw new BadGatewayError("No MPEG-TS segments fetched from Wonosobo stream");
    }

    return Buffer.concat(chunks);
  }

  private async withSessionRetry<T>(
    camera: CctvCamera,
    fn: (session: CachedWonosoboStream) => Promise<T>
  ): Promise<T> {
    const session = await this.resolveStreamSession(camera, false);
    try {
      return await fn(session);
    } catch {
      this.streamCache.delete(camera.id);
      this.tokenCache.delete(camera.id);
      const fresh = await this.resolveStreamSession(camera, true);
      return fn(fresh);
    }
  }

  async captureScreenshot(
    camera: CctvCamera,
    options: ScreenshotOptions = {}
  ): Promise<MediaCaptureOutput> {
    return this.withSessionRetry(camera, async (session) => {
      const tsBuffer = await this.fetchTokenizedHlsBuffer(session, 0.5);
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
    const durationSeconds =
      options.durationSeconds ?? getSettings().capture.defaultClipDurationSeconds;

    return this.withSessionRetry(camera, async (session) => {
      const tsBuffer = await this.fetchTokenizedHlsBuffer(
        session,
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
