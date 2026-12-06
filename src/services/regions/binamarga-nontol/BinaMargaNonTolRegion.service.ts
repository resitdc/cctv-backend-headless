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
  BINAMARGA_PAGE_HEADERS,
  BINAMARGA_REGION_CODE,
  BINAMARGA_REGION_NAME,
  BINAMARGA_SOURCE_PAGE_URL,
  BINAMARGA_STREAM_HEADERS,
} from "./binamarga-nontol.constants";
import {
  extractDirectHlsUrl,
  extractHubnetIframeUrl,
  parseBinaMargaCamerasFromHtml,
} from "./binamarga-nontol.helpers";

const BINAMARGA_HTTPS_AGENT = new https.Agent({ rejectUnauthorized: false });

export class BinaMargaNonTolRegionService implements IRegionProvider {
  readonly regionCode = BINAMARGA_REGION_CODE;
  readonly regionName = BINAMARGA_REGION_NAME;
  readonly sourceUrl = BINAMARGA_SOURCE_PAGE_URL;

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
          const response = await axios.get<string>(BINAMARGA_SOURCE_PAGE_URL, {
            headers: BINAMARGA_PAGE_HEADERS,
            responseType: "text",
            timeout: getSettings().upstream.requestTimeoutMs,
          });

          const cameras = parseBinaMargaCamerasFromHtml(
            String(response.data ?? "")
          );
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on Bina Marga Jalan Non-Tol portal"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Bina Marga Jalan Non-Tol CCTV list: ${error?.message || "Unknown error"}`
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

  private async resolveLiveStream(
    camera: CctvCamera
  ): Promise<{ streamUrl: string; isFmp4: boolean }> {
    const playerUrl = camera.streamUrl;
    if (!playerUrl) {
      throw new BadRequestError(
        `Camera ${camera.id} does not have a valid player URL`
      );
    }

    const isMediaMtxFmp4 = (url: string): boolean =>
      /mitradarat-vidstream\.kemenhub\.go\.id|apps\.ptbtu\.com/i.test(url);

    if (/\.m3u8(?:\?|$)/i.test(playerUrl)) {
      return {
        streamUrl: playerUrl,
        isFmp4: isMediaMtxFmp4(playerUrl),
      };
    }

    const timeout = getSettings().upstream.requestTimeoutMs;
    let playerHtml = "";

    // Retry once on transient HTTP 500 returned occasionally by /play-hls/{id}/ch
    for (let attempt = 0; attempt < 2; attempt++) {
      const res = await axios.get<string>(playerUrl, {
        headers: BINAMARGA_PAGE_HEADERS,
        responseType: "text",
        timeout,
        validateStatus: () => true,
      });
      if (res.status === 200 && String(res.data ?? "").length > 0) {
        playerHtml = String(res.data);
        break;
      }
    }

    if (!playerHtml) {
      throw new BadGatewayError(
        `Bina Marga player page unavailable for camera '${camera.id}'`
      );
    }

    const directHls = extractDirectHlsUrl(playerHtml);
    if (directHls) {
      return {
        streamUrl: directHls,
        isFmp4: isMediaMtxFmp4(directHls),
      };
    }

    const hubnetIframeUrl = extractHubnetIframeUrl(playerHtml);
    if (hubnetIframeUrl) {
      const iframeRes = await axios.get<string>(hubnetIframeUrl, {
        headers: {
          ...BINAMARGA_PAGE_HEADERS,
          Referer: playerUrl,
        },
        responseType: "text",
        timeout,
        validateStatus: () => true,
      });

      if (iframeRes.status === 200) {
        const hlsUrl = extractDirectHlsUrl(String(iframeRes.data ?? ""));
        if (hlsUrl) {
          return {
            streamUrl: hlsUrl,
            isFmp4: isMediaMtxFmp4(hlsUrl),
          };
        }
      }
    }

    throw new BadGatewayError(
      `Unable to resolve live HLS stream for Bina Marga camera '${camera.id}'`
    );
  }

  async captureScreenshot(
    camera: CctvCamera,
    options: ScreenshotOptions = {}
  ): Promise<MediaCaptureOutput> {
    const { streamUrl, isFmp4 } = await this.resolveLiveStream(camera);

    if (isFmp4) {
      return captureAxiosFmp4HlsScreenshot({
        streamUrl,
        headers: BINAMARGA_STREAM_HEADERS,
        httpsAgent: BINAMARGA_HTTPS_AGENT,
        format: options.format,
        width: options.width,
      });
    }

    return captureAxiosHlsScreenshot({
      streamUrl,
      headers: BINAMARGA_STREAM_HEADERS,
      httpsAgent: BINAMARGA_HTTPS_AGENT,
      format: options.format,
      width: options.width,
    });
  }

  async captureClip(
    camera: CctvCamera,
    options: ClipOptions = {}
  ): Promise<MediaCaptureOutput> {
    const { streamUrl, isFmp4 } = await this.resolveLiveStream(camera);

    if (isFmp4) {
      return captureAxiosFmp4HlsClip({
        streamUrl,
        headers: BINAMARGA_STREAM_HEADERS,
        httpsAgent: BINAMARGA_HTTPS_AGENT,
        durationSeconds: options.durationSeconds,
        width: options.width,
      });
    }

    return captureAxiosHlsClip({
      streamUrl,
      headers: BINAMARGA_STREAM_HEADERS,
      httpsAgent: BINAMARGA_HTTPS_AGENT,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
