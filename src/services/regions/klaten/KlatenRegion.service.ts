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
  captureBufferedClip,
  captureBufferedScreenshot,
} from "@utils/mediaCapture";
import { IRegionProvider } from "../base/RegionProvider.interface";
import {
  KLATEN_API_HEADERS,
  KLATEN_API_URL,
  KLATEN_DOMAIN_ID,
  KLATEN_REGION_CODE,
  KLATEN_REGION_NAME,
  KLATEN_SOURCE_PAGE_URL,
  KLATEN_STREAM_HEADERS,
} from "./klaten.constants";
import { mapKlatenCameras } from "./klaten.helpers";
import { KlatenCameraItem, KlatenCamerasResponse } from "./klaten.types";

// stream.klaten.go.id:8080 serves a valid Sectigo wildcard cert (*.klaten.go.id) without its intermediate chain.
const KLATEN_STREAM_HTTPS_AGENT = new https.Agent({
  rejectUnauthorized: false,
});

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

export class KlatenRegionService implements IRegionProvider {
  readonly regionCode = KLATEN_REGION_CODE;
  readonly regionName = KLATEN_REGION_NAME;
  readonly sourceUrl = KLATEN_SOURCE_PAGE_URL;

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
          const allItems: KlatenCameraItem[] = [];
          let page = 1;
          let totalPages = 1;

          while (page <= totalPages) {
            const response = await axios.get<KlatenCamerasResponse>(
              KLATEN_API_URL,
              {
                params: {
                  page,
                  size: 100,
                  camera_group_id: "",
                  domainId: KLATEN_DOMAIN_ID,
                },
                headers: KLATEN_API_HEADERS,
                timeout: getSettings().upstream.requestTimeoutMs,
              }
            );

            const items = response.data?.data;
            if (!Array.isArray(items)) {
              throw new BadGatewayError(
                "Unexpected response format from Kabupaten Klaten CCTV API"
              );
            }

            allItems.push(...items);
            totalPages = Math.max(
              1,
              Number(response.data?.paging?.total_page) || 1
            );
            if (items.length === 0) break;
            page += 1;
          }

          const cameras = mapKlatenCameras(allItems);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras returned by Kabupaten Klaten CCTV API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Klaten CCTV list: ${error?.message || "Unknown error"}`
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

  private async fetchPlaylistSegments(
    playlistUrl: string
  ): Promise<ParsedHlsSegment[]> {
    const res = await axios.get<string>(playlistUrl, {
      headers: KLATEN_STREAM_HEADERS,
      responseType: "text",
      httpsAgent: KLATEN_STREAM_HTTPS_AGENT,
      timeout: getSettings().upstream.requestTimeoutMs,
      validateStatus: () => true,
    });

    if (res.status !== 200 || !String(res.data).includes("#EXTM3U")) {
      throw new BadGatewayError(
        `Kabupaten Klaten HLS playlist unavailable (HTTP ${res.status})`
      );
    }

    const segments = parseMediaPlaylist(String(res.data), playlistUrl);
    if (segments.length === 0) {
      throw new BadGatewayError(
        "Kabupaten Klaten HLS playlist returned no segments"
      );
    }
    return segments;
  }

  private async fetchSegmentBuffer(segmentUrl: string): Promise<Buffer> {
    const res = await axios.get<ArrayBuffer>(segmentUrl, {
      headers: KLATEN_STREAM_HEADERS,
      responseType: "arraybuffer",
      httpsAgent: KLATEN_STREAM_HTTPS_AGENT,
      timeout: getSettings().upstream.requestTimeoutMs,
      validateStatus: () => true,
    });

    if (res.status !== 200 || !res.data || res.data.byteLength === 0) {
      throw new BadGatewayError(
        `Failed to fetch Kabupaten Klaten HLS segment (HTTP ${res.status})`
      );
    }

    return Buffer.from(res.data);
  }

  private async fetchMpegTsBuffer(
    playlistUrl: string,
    targetDurationSeconds: number
  ): Promise<Buffer> {
    const deadline = Date.now() + getSettings().capture.timeoutMs - 4000;
    const downloadedUrls = new Set<string>();
    const chunks: Buffer[] = [];
    let collectedSeconds = 0;

    while (collectedSeconds < targetDurationSeconds) {
      const segments = await this.fetchPlaylistSegments(playlistUrl);

      let selected: ParsedHlsSegment[];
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
        const buf = await this.fetchSegmentBuffer(seg.url);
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
      throw new BadGatewayError(
        "No MPEG-TS segments fetched for Kabupaten Klaten"
      );
    }

    return Buffer.concat(chunks);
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

    const tsBuffer = await this.fetchMpegTsBuffer(camera.streamUrl, 0.5);
    return captureBufferedScreenshot({
      inputBuffer: tsBuffer,
      inputExtension: "ts",
      inputFormat: "mpegts",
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

    const durationSeconds =
      options.durationSeconds ?? getSettings().capture.defaultClipDurationSeconds;
    const tsBuffer = await this.fetchMpegTsBuffer(
      camera.streamUrl,
      durationSeconds
    );
    return captureBufferedClip({
      inputBuffer: tsBuffer,
      inputExtension: "ts",
      inputFormat: "mpegts",
      durationSeconds,
      width: options.width,
    });
  }
}
