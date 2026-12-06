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
  BWS_SUM5_API_HEADERS,
  BWS_SUM5_CCTVS_API_URL,
  BWS_SUM5_MARKERS_API_URL,
  BWS_SUM5_REGION_CODE,
  BWS_SUM5_REGION_NAME,
  BWS_SUM5_SNAPSHOT_HEADERS,
  BWS_SUM5_SOURCE_PAGE_URL,
} from "./bwsSumatera5.constants";
import {
  DetectedSnapshotImage,
  detectSnapshotImageType,
  mapBwsSum5Cameras,
} from "./bwsSumatera5.helpers";
import {
  BwsSum5RawCctvItem,
  BwsSum5RawMarkerItem,
} from "./bwsSumatera5.types";

export class BwsSumatera5RegionService implements IRegionProvider {
  readonly regionCode = BWS_SUM5_REGION_CODE;
  readonly regionName = BWS_SUM5_REGION_NAME;
  readonly sourceUrl = BWS_SUM5_SOURCE_PAGE_URL;

  getRegionInfo(): RegionInfo {
    return {
      code: this.regionCode,
      name: this.regionName,
      sourceUrl: this.sourceUrl,
    };
  }

  private async fetchMarkersBestEffort(): Promise<BwsSum5RawMarkerItem[]> {
    try {
      const response = await axios.get<BwsSum5RawMarkerItem[]>(
        BWS_SUM5_MARKERS_API_URL,
        {
          headers: BWS_SUM5_API_HEADERS,
          timeout: getSettings().upstream.requestTimeoutMs,
        }
      );
      return Array.isArray(response.data) ? response.data : [];
    } catch {
      return [];
    }
  }

  private async isSnapshotReachable(streamUrl: string): Promise<boolean> {
    try {
      const bustUrl = new URL(streamUrl);
      bustUrl.searchParams.set("v", String(Date.now()));
      const res = await axios.head(bustUrl.toString(), {
        headers: BWS_SUM5_SNAPSHOT_HEADERS,
        timeout: 6000,
        validateStatus: () => true,
      });
      return res.status === 200;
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
          const [cctvsResponse, markers] = await Promise.all([
            axios.get<BwsSum5RawCctvItem[]>(BWS_SUM5_CCTVS_API_URL, {
              headers: BWS_SUM5_API_HEADERS,
              timeout: getSettings().upstream.requestTimeoutMs,
            }),
            this.fetchMarkersBestEffort(),
          ]);

          const items = Array.isArray(cctvsResponse.data)
            ? cctvsResponse.data
            : [];
          const mapped = mapBwsSum5Cameras(items, markers);
          const checks = await Promise.all(
            mapped.map(async (cam) => ({
              cam,
              ok: await this.isSnapshotReachable(cam.streamUrl),
            }))
          );
          const cameras = checks.filter((c) => c.ok).map((c) => c.cam);

          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No live CCTV cameras found on BWS Sumatera V API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch BWS Sumatera V CCTV list: ${error?.message || "Unknown error"}`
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
  ): Promise<{ buffer: Buffer; detected: DetectedSnapshotImage }> {
    const bustUrl = new URL(streamUrl);
    bustUrl.searchParams.set("v", String(Date.now()));

    const response = await axios.get<ArrayBuffer>(bustUrl.toString(), {
      headers: BWS_SUM5_SNAPSHOT_HEADERS,
      responseType: "arraybuffer",
      timeout: getSettings().capture.timeoutMs,
      validateStatus: () => true,
    });

    if (response.status !== 200) {
      throw new BadGatewayError(
        `BWS Sumatera V snapshot returned HTTP ${response.status}`
      );
    }

    const buffer = Buffer.from(response.data);
    const detected = detectSnapshotImageType(buffer);
    if (!detected) {
      throw new BadGatewayError(
        "BWS Sumatera V snapshot did not return a valid image"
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
