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
  BANGKA_BELITUNG_API_HEADERS,
  BANGKA_BELITUNG_CCTVS_API_URL,
  BANGKA_BELITUNG_MARKERS_API_URL,
  BANGKA_BELITUNG_REGION_CODE,
  BANGKA_BELITUNG_REGION_NAME,
  BANGKA_BELITUNG_SNAPSHOT_HEADERS,
  BANGKA_BELITUNG_SOURCE_PAGE_URL,
} from "./bangkaBelitung.constants";
import {
  DetectedImageType,
  detectImageTypeFromBuffer,
  mapBangkaBelitungCameras,
} from "./bangkaBelitung.helpers";
import {
  BangkaBelitungRawCctvItem,
  BangkaBelitungRawMarkerItem,
} from "./bangkaBelitung.types";

export class BangkaBelitungRegionService implements IRegionProvider {
  readonly regionCode = BANGKA_BELITUNG_REGION_CODE;
  readonly regionName = BANGKA_BELITUNG_REGION_NAME;
  readonly sourceUrl = BANGKA_BELITUNG_SOURCE_PAGE_URL;

  getRegionInfo(): RegionInfo {
    return {
      code: this.regionCode,
      name: this.regionName,
      sourceUrl: this.sourceUrl,
    };
  }

  private async fetchMarkersBestEffort(): Promise<BangkaBelitungRawMarkerItem[]> {
    try {
      const response = await axios.get<BangkaBelitungRawMarkerItem[]>(
        BANGKA_BELITUNG_MARKERS_API_URL,
        {
          headers: BANGKA_BELITUNG_API_HEADERS,
          timeout: getSettings().upstream.requestTimeoutMs,
        }
      );
      return Array.isArray(response.data) ? response.data : [];
    } catch {
      return [];
    }
  }

  async listCameras(forceRefresh = false): Promise<CctvCamera[]> {
    return cctvListCache.getOrLoad(
      this.regionCode,
      forceRefresh,
      async () => {
        try {
          const [cctvsResponse, markers] = await Promise.all([
            axios.get<BangkaBelitungRawCctvItem[]>(
              BANGKA_BELITUNG_CCTVS_API_URL,
              {
                headers: BANGKA_BELITUNG_API_HEADERS,
                timeout: getSettings().upstream.requestTimeoutMs,
              }
            ),
            this.fetchMarkersBestEffort(),
          ]);

          const items = Array.isArray(cctvsResponse.data)
            ? cctvsResponse.data
            : [];
          const cameras = mapBangkaBelitungCameras(items, markers);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on BWS Bangka Belitung API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch BWS Bangka Belitung CCTV list: ${error?.message || "Unknown error"}`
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
  ): Promise<{ buffer: Buffer; detected: DetectedImageType }> {
    const bustUrl = new URL(streamUrl);
    bustUrl.searchParams.set("t", String(Date.now()));

    const response = await axios.get<ArrayBuffer>(bustUrl.toString(), {
      headers: BANGKA_BELITUNG_SNAPSHOT_HEADERS,
      responseType: "arraybuffer",
      timeout: getSettings().capture.timeoutMs,
      validateStatus: () => true,
    });

    if (response.status !== 200) {
      throw new BadGatewayError(
        `BWS Bangka Belitung snapshot returned HTTP ${response.status}`
      );
    }

    const buffer = Buffer.from(response.data);
    const detected = detectImageTypeFromBuffer(buffer);
    if (!detected) {
      throw new BadGatewayError(
        "BWS Bangka Belitung snapshot did not return a valid image"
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
