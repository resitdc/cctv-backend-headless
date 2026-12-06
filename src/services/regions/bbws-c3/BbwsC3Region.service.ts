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
  BBWS_C3_API_HEADERS,
  BBWS_C3_MARKERS_API_URL,
  BBWS_C3_REGION_CODE,
  BBWS_C3_REGION_NAME,
  BBWS_C3_SNAPSHOT_HEADERS,
  BBWS_C3_SOURCE_PAGE_URL,
  BBWS_C3_STATION_CCTVS_API_URL,
} from "./bbwsC3.constants";
import {
  BbwsC3DetectedImage,
  detectBbwsC3ImageType,
  mapBbwsC3Cameras,
} from "./bbwsC3.helpers";
import { BbwsC3RawCctvItem, BbwsC3RawMarkerItem } from "./bbwsC3.types";

const MAX_SNAPSHOT_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export class BbwsC3RegionService implements IRegionProvider {
  readonly regionCode = BBWS_C3_REGION_CODE;
  readonly regionName = BBWS_C3_REGION_NAME;
  readonly sourceUrl = BBWS_C3_SOURCE_PAGE_URL;

  getRegionInfo(): RegionInfo {
    return {
      code: this.regionCode,
      name: this.regionName,
      sourceUrl: this.sourceUrl,
    };
  }

  private async isFreshLiveSnapshot(streamUrl: string): Promise<boolean> {
    try {
      const bustUrl = new URL(streamUrl);
      bustUrl.searchParams.set("v", String(Date.now()));
      const res = await axios.head(bustUrl.toString(), {
        headers: BBWS_C3_SNAPSHOT_HEADERS,
        timeout: 6000,
        validateStatus: () => true,
      });
      if (res.status !== 200) return false;

      const lastModified = res.headers["last-modified"];
      if (typeof lastModified === "string" && lastModified) {
        const ts = Date.parse(lastModified);
        if (Number.isFinite(ts) && Date.now() - ts > MAX_SNAPSHOT_AGE_MS) {
          return false;
        }
      }

      return true;
    } catch {
      return false;
    }
  }

  async listCameras(forceRefresh = false): Promise<CctvCamera[]> {
    return cctvListCache.getOrLoad(
      this.regionCode,
      forceRefresh,
      async () => {
        try {
          const timeout = getSettings().upstream.requestTimeoutMs;
          const markersRes = await axios.get<BbwsC3RawMarkerItem[]>(
            BBWS_C3_MARKERS_API_URL,
            {
              headers: BBWS_C3_API_HEADERS,
              timeout,
            }
          );

          const markers = Array.isArray(markersRes.data) ? markersRes.data : [];
          const stationResults = await Promise.all(
            markers.map(async (marker) => {
              const stationId = String(marker.id ?? "").trim();
              if (!stationId) return [];
              try {
                const res = await axios.get<BbwsC3RawCctvItem[]>(
                  BBWS_C3_STATION_CCTVS_API_URL(stationId),
                  {
                    headers: BBWS_C3_API_HEADERS,
                    timeout,
                    validateStatus: () => true,
                  }
                );
                if (res.status !== 200 || !Array.isArray(res.data)) return [];
                return res.data.map((cctv) => ({ cctv, marker }));
              } catch {
                return [];
              }
            })
          );

          const mapped = mapBbwsC3Cameras(stationResults.flat());
          const liveChecks = await Promise.all(
            mapped.map(async (cam) => ({
              cam,
              ok: await this.isFreshLiveSnapshot(cam.streamUrl),
            }))
          );
          const cameras = liveChecks.filter((c) => c.ok).map((c) => c.cam);

          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No live CCTV cameras found on BBWS C3 API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch BBWS C3 CCTV list: ${error?.message || "Unknown error"}`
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

  private async fetchLiveSnapshot(
    streamUrl: string
  ): Promise<{ buffer: Buffer; detected: BbwsC3DetectedImage }> {
    const bustUrl = new URL(streamUrl);
    bustUrl.searchParams.set("v", String(Date.now()));

    const response = await axios.get<ArrayBuffer>(bustUrl.toString(), {
      headers: BBWS_C3_SNAPSHOT_HEADERS,
      responseType: "arraybuffer",
      timeout: getSettings().capture.timeoutMs,
      validateStatus: () => true,
    });

    if (response.status !== 200) {
      throw new BadGatewayError(
        `BBWS C3 snapshot returned HTTP ${response.status}`
      );
    }

    const buffer = Buffer.from(response.data);
    const detected = detectBbwsC3ImageType(buffer);
    if (!detected) {
      throw new BadGatewayError(
        "BBWS C3 snapshot did not return a valid image"
      );
    }

    return { buffer, detected };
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

    const format =
      options.format || getSettings().capture.defaultScreenshotFormat;
    const { buffer, detected } = await this.fetchLiveSnapshot(camera.streamUrl);

    const requestedExt = format === "jpeg" ? "jpg" : format;
    if (detected.extension === requestedExt && !options.width) {
      return {
        buffer,
        mimeType: detected.mimeType,
        extension: detected.extension,
        sizeBytes: buffer.length,
        capturedAt: new Date().toISOString(),
      };
    }

    return captureBufferedScreenshot({
      inputBuffer: buffer,
      inputExtension: detected.extension,
      format,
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
      options.durationSeconds ??
      getSettings().capture.defaultClipDurationSeconds;
    const { buffer, detected } = await this.fetchLiveSnapshot(camera.streamUrl);

    return captureBufferedClip({
      inputBuffer: buffer,
      inputExtension: detected.extension,
      inputArgs: ["-loop", "1", "-framerate", "2"],
      durationSeconds,
      width: options.width,
    });
  }
}
