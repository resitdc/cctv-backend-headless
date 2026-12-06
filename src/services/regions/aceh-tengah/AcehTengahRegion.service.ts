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
  captureBufferedScreenshot,
} from "@utils/mediaCapture";
import { IRegionProvider } from "../base/RegionProvider.interface";
import {
  ACEH_TENGAH_FRAME_BASE_URL,
  ACEH_TENGAH_HTTPS_AGENT,
  ACEH_TENGAH_PAGE_HEADERS,
  ACEH_TENGAH_REGION_CODE,
  ACEH_TENGAH_REGION_NAME,
  ACEH_TENGAH_SOURCE_PAGE_URL,
  ACEH_TENGAH_STREAM_HEADERS,
} from "./acehTengah.constants";
import {
  extractAcehTengahItemsFromHtml,
  mapAcehTengahCameras,
} from "./acehTengah.helpers";

export class AcehTengahRegionService implements IRegionProvider {
  readonly regionCode = ACEH_TENGAH_REGION_CODE;
  readonly regionName = ACEH_TENGAH_REGION_NAME;
  readonly sourceUrl = ACEH_TENGAH_SOURCE_PAGE_URL;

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
          const response = await axios.get<string>(ACEH_TENGAH_SOURCE_PAGE_URL, {
            headers: ACEH_TENGAH_PAGE_HEADERS,
            httpsAgent: ACEH_TENGAH_HTTPS_AGENT,
            responseType: "text",
            timeout: getSettings().upstream.requestTimeoutMs,
          });

          const items = extractAcehTengahItemsFromHtml(
            String(response.data ?? "")
          );
          const cameras = mapAcehTengahCameras(items);
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on Kabupaten Aceh Tengah (PEMATANG) portal"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kabupaten Aceh Tengah CCTV list: ${error?.message || "Unknown error"}`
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
    if (!camera.streamUrl) {
      throw new BadRequestError(
        `Camera ${camera.id} does not have a valid stream URL`
      );
    }

    const slug =
      typeof camera.raw?.slug === "string" && camera.raw.slug
        ? camera.raw.slug
        : camera.id;
    const frameUrl = `${ACEH_TENGAH_FRAME_BASE_URL}?src=${encodeURIComponent(slug)}`;
    const format = options.format || getSettings().capture.defaultScreenshotFormat;

    try {
      const response = await axios.get<ArrayBuffer>(frameUrl, {
        headers: ACEH_TENGAH_STREAM_HEADERS,
        httpsAgent: ACEH_TENGAH_HTTPS_AGENT,
        responseType: "arraybuffer",
        timeout: getSettings().capture.timeoutMs,
      });
      const buffer = Buffer.from(response.data);
      if (buffer.length > 2 && buffer[0] === 0xff && buffer[1] === 0xd8) {
        if (format === "jpeg" && !options.width) {
          return {
            buffer,
            mimeType: "image/jpeg",
            extension: "jpg",
            sizeBytes: buffer.length,
            capturedAt: new Date().toISOString(),
          };
        }
        return captureBufferedScreenshot({
          inputBuffer: buffer,
          inputExtension: "jpg",
          format,
          width: options.width,
        });
      }
    } catch {
      // Fall back to fMP4 HLS screenshot if go2rtc frame.jpeg is unavailable.
    }

    return captureAxiosFmp4HlsScreenshot({
      streamUrl: camera.streamUrl,
      headers: ACEH_TENGAH_STREAM_HEADERS,
      httpsAgent: ACEH_TENGAH_HTTPS_AGENT,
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

    return captureAxiosFmp4HlsClip({
      streamUrl: camera.streamUrl,
      headers: ACEH_TENGAH_STREAM_HEADERS,
      httpsAgent: ACEH_TENGAH_HTTPS_AGENT,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
