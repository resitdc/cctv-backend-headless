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
  captureAxiosFmp4HlsClip,
  captureAxiosFmp4HlsScreenshot,
} from "@utils/mediaCapture";
import { IRegionProvider } from "../base/RegionProvider.interface";
import {
  METRO_API_HEADERS,
  METRO_ORIGIN,
  METRO_PAGE_HEADERS,
  METRO_REGION_CODE,
  METRO_REGION_NAME,
  METRO_SET_SESSION_URL,
  METRO_SOURCE_PAGE_URL,
  METRO_SPLASH_URL,
  METRO_STREAM_HEADERS,
  METRO_STREAM_RESOLVER_BASE_URL,
} from "./metro.constants";
import {
  extractMetroCsrfToken,
  parseMetroCamerasFromHtml,
} from "./metro.helpers";
import { MetroStreamResolverResponse } from "./metro.types";

const mergeCookies = (
  jar: Map<string, string>,
  setCookieHeaders?: string[] | string
): void => {
  if (!setCookieHeaders) return;
  const list = Array.isArray(setCookieHeaders)
    ? setCookieHeaders
    : [setCookieHeaders];
  for (const entry of list) {
    const pair = entry.split(";")[0]?.trim();
    if (!pair) continue;
    const eq = pair.indexOf("=");
    if (eq > 0) {
      jar.set(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim());
    }
  }
};

const formatCookies = (jar: Map<string, string>): string =>
  Array.from(jar.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join("; ");

export class MetroRegionService implements IRegionProvider {
  readonly regionCode = METRO_REGION_CODE;
  readonly regionName = METRO_REGION_NAME;
  readonly sourceUrl = METRO_SOURCE_PAGE_URL;

  getRegionInfo(): RegionInfo {
    return {
      code: this.regionCode,
      name: this.regionName,
      sourceUrl: this.sourceUrl,
    };
  }

  private async fetchMapHtml(): Promise<string> {
    const timeout = getSettings().upstream.requestTimeoutMs;
    const jar = new Map<string, string>();

    const splashRes = await axios.get<string>(METRO_SPLASH_URL, {
      headers: METRO_PAGE_HEADERS,
      responseType: "text",
      timeout,
    });
    mergeCookies(jar, splashRes.headers["set-cookie"]);

    const csrfToken = extractMetroCsrfToken(String(splashRes.data ?? ""));
    if (csrfToken) {
      const sessionRes = await axios.post(
        METRO_SET_SESSION_URL,
        {},
        {
          headers: {
            ...METRO_API_HEADERS,
            "Content-Type": "application/json",
            "X-CSRF-TOKEN": csrfToken,
            Cookie: formatCookies(jar),
            Referer: METRO_SPLASH_URL,
            Origin: METRO_ORIGIN,
          },
          timeout,
          validateStatus: () => true,
        }
      );
      mergeCookies(jar, sessionRes.headers["set-cookie"]);
    }

    const mapRes = await axios.get<string>(METRO_SOURCE_PAGE_URL, {
      headers: {
        ...METRO_PAGE_HEADERS,
        Cookie: formatCookies(jar),
      },
      responseType: "text",
      timeout,
    });

    return String(mapRes.data ?? "");
  }

  private async resolveLiveHlsUrl(cameraId: string): Promise<string> {
    const url = `${METRO_STREAM_RESOLVER_BASE_URL}/${encodeURIComponent(cameraId)}`;
    const res = await axios.get<MetroStreamResolverResponse>(url, {
      headers: METRO_API_HEADERS,
      timeout: getSettings().upstream.requestTimeoutMs,
      validateStatus: () => true,
    });

    const hlsUrl = String(res.data?.hls_url ?? "").trim();
    if (res.status !== 200 || !hlsUrl || !/^https?:\/\//i.test(hlsUrl)) {
      const detail = res.data?.error || `HTTP ${res.status}`;
      throw new BadGatewayError(
        `Kota Metro on-demand stream '${cameraId}' unavailable (${detail})`
      );
    }

    return hlsUrl;
  }

  async listCameras(forceRefresh = false): Promise<CctvCamera[]> {
    return cctvListCache.getOrLoad(
      this.regionCode,
      forceRefresh,
      async () => {
        try {
          const html = await this.fetchMapHtml();
          const cameras = parseMetroCamerasFromHtml(html);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on Kota Metro (Metro Maps) portal"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kota Metro CCTV list: ${error?.message || "Unknown error"}`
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
    const hlsUrl = await this.resolveLiveHlsUrl(camera.id);

    return captureAxiosFmp4HlsScreenshot({
      streamUrl: hlsUrl,
      headers: METRO_STREAM_HEADERS,
      format: options.format,
      width: options.width,
    });
  }

  async captureClip(
    camera: CctvCamera,
    options: ClipOptions = {}
  ): Promise<MediaCaptureOutput> {
    const hlsUrl = await this.resolveLiveHlsUrl(camera.id);

    return captureAxiosFmp4HlsClip({
      streamUrl: hlsUrl,
      headers: METRO_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
