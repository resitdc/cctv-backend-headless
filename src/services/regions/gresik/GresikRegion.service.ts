import crypto from "crypto";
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
  GRESIK_API_BASE_URL,
  GRESIK_API_HEADERS,
  GRESIK_REGION_CODE,
  GRESIK_REGION_NAME,
  GRESIK_SOURCE_PAGE_URL,
  GRESIK_STREAM_HEADERS,
} from "./gresik.constants";
import { mapGresikCameras, toAbsoluteGresikUrl } from "./gresik.helpers";
import {
  GresikMarkersResponse,
  GresikStartStreamResponse,
} from "./gresik.types";

const STREAM_WARMUP_MAX_ATTEMPTS = 20;
const STREAM_WARMUP_INTERVAL_MS = 500;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export class GresikRegionService implements IRegionProvider {
  readonly regionCode = GRESIK_REGION_CODE;
  readonly regionName = GRESIK_REGION_NAME;
  readonly sourceUrl = GRESIK_SOURCE_PAGE_URL;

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
          const response = await axios.get<GresikMarkersResponse>(
            `${GRESIK_API_BASE_URL}/markers`,
            {
              params: { mode: "per_device" },
              headers: GRESIK_API_HEADERS,
              timeout: getSettings().upstream.requestTimeoutMs,
            }
          );

          const markers = response.data?.markers;
          if (!Array.isArray(markers)) {
            throw new BadGatewayError(
              "Unexpected response format from CCTV Kanjeng Gresik API"
            );
          }

          const cameras = mapGresikCameras(markers);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras returned by CCTV Kanjeng Gresik API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Gresik CCTV list: ${error?.message || "Unknown error"}`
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

  private async waitForHlsPlaylistReady(playlistUrl: string): Promise<void> {
    for (let attempt = 0; attempt < STREAM_WARMUP_MAX_ATTEMPTS; attempt += 1) {
      const res = await axios.get<string>(playlistUrl, {
        headers: GRESIK_STREAM_HEADERS,
        responseType: "text",
        timeout: 8000,
        validateStatus: () => true,
      });

      if (
        res.status === 200 &&
        typeof res.data === "string" &&
        res.data.includes("#EXTM3U")
      ) {
        if (res.data.includes("#EXTINF")) {
          return;
        }

        const variantLine = res.data
          .split(/\r?\n/)
          .map((line) => line.trim())
          .find((line) => line && !line.startsWith("#"));

        if (variantLine) {
          const variantUrl = new URL(variantLine, playlistUrl).toString();
          const variantRes = await axios.get<string>(variantUrl, {
            headers: GRESIK_STREAM_HEADERS,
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
      }

      await sleep(STREAM_WARMUP_INTERVAL_MS);
    }

    throw new BadGatewayError(
      `Gresik HLS stream did not become ready in time (${playlistUrl})`
    );
  }

  private async withOnDemandStream<T>(
    camera: CctvCamera,
    fn: (streamUrl: string) => Promise<T>
  ): Promise<T> {
    const viewerId = crypto.randomUUID();
    const startUrl = `${GRESIK_API_BASE_URL}/cctv/${encodeURIComponent(camera.id)}/start`;
    const stopUrl = `${GRESIK_API_BASE_URL}/cctv/${encodeURIComponent(camera.id)}/stop`;

    let started = false;
    try {
      const startRes = await axios.post<GresikStartStreamResponse>(
        startUrl,
        undefined,
        {
          params: {
            viewer_id: viewerId,
            context: "public",
            quality: "auto",
          },
          headers: GRESIK_API_HEADERS,
          timeout: getSettings().upstream.requestTimeoutMs,
        }
      );

      if (!startRes.data?.ok || !startRes.data?.hls_url) {
        throw new BadGatewayError(
          `Failed to start Kabupaten Gresik stream for '${camera.id}': ${startRes.data?.message || "Unknown error"}`
        );
      }

      started = true;
      const hlsUrl = toAbsoluteGresikUrl(startRes.data.hls_url);
      await this.waitForHlsPlaylistReady(hlsUrl);

      if (camera.streamUrl !== hlsUrl) {
        await cctvListCache
          .updateCamera(this.regionCode, {
            ...camera,
            streamUrl: hlsUrl,
          })
          .catch(() => undefined);
      }

      return await fn(hlsUrl);
    } catch (error: any) {
      if (error instanceof BadGatewayError) {
        throw error;
      }
      throw new BadGatewayError(
        `Failed to capture Kabupaten Gresik stream for '${camera.id}': ${error?.message || "Unknown error"}`
      );
    } finally {
      if (started) {
        await axios
          .post(stopUrl, undefined, {
            params: { viewer_id: viewerId },
            headers: GRESIK_API_HEADERS,
            timeout: 5000,
          })
          .catch(() => undefined);
      }
    }
  }

  async captureScreenshot(
    camera: CctvCamera,
    options: ScreenshotOptions = {}
  ): Promise<MediaCaptureOutput> {
    return this.withOnDemandStream(camera, (streamUrl) =>
      captureStreamScreenshot({
        streamUrl,
        headers: GRESIK_STREAM_HEADERS,
        format: options.format,
        width: options.width,
      })
    );
  }

  async captureClip(
    camera: CctvCamera,
    options: ClipOptions = {}
  ): Promise<MediaCaptureOutput> {
    return this.withOnDemandStream(camera, (streamUrl) =>
      captureStreamClip({
        streamUrl,
        headers: GRESIK_STREAM_HEADERS,
        durationSeconds: options.durationSeconds,
        width: options.width,
      })
    );
  }
}
