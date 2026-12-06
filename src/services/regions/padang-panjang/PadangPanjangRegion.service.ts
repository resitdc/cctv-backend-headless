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
} from "@utils/mediaCapture";
import { IRegionProvider } from "../base/RegionProvider.interface";
import {
  PADANG_PANJANG_API_HEADERS,
  PADANG_PANJANG_API_URL,
  PADANG_PANJANG_REGION_CODE,
  PADANG_PANJANG_REGION_NAME,
  PADANG_PANJANG_SOURCE_PAGE_URL,
  PADANG_PANJANG_STREAM_HEADERS,
} from "./padang-panjang.constants";
import { mapPadangPanjangCameras } from "./padang-panjang.helpers";
import { PadangPanjangApiResponse } from "./padang-panjang.types";

// Both cctv.padangpanjang.go.id and mtx.padangpanjang.go.id:3443 omit their intermediate CA chain.
const PADANG_PANJANG_HTTPS_AGENT = new https.Agent({
  rejectUnauthorized: false,
});

export class PadangPanjangRegionService implements IRegionProvider {
  readonly regionCode = PADANG_PANJANG_REGION_CODE;
  readonly regionName = PADANG_PANJANG_REGION_NAME;
  readonly sourceUrl = PADANG_PANJANG_SOURCE_PAGE_URL;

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
          const response = await axios.get<PadangPanjangApiResponse>(
            PADANG_PANJANG_API_URL,
            {
              headers: PADANG_PANJANG_API_HEADERS,
              httpsAgent: PADANG_PANJANG_HTTPS_AGENT,
              timeout: getSettings().upstream.requestTimeoutMs,
            }
          );

          const cameras = mapPadangPanjangCameras(response.data ?? {});
          if (cameras.length === 0) {
            throw new BadGatewayError(
              "No CCTV cameras found on Kota Padang Panjang API"
            );
          }

          return cameras;
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kota Padang Panjang CCTV list: ${error?.message || "Unknown error"}`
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

    return captureAxiosFmp4HlsScreenshot({
      streamUrl: camera.streamUrl,
      headers: PADANG_PANJANG_STREAM_HEADERS,
      httpsAgent: PADANG_PANJANG_HTTPS_AGENT,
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
      headers: PADANG_PANJANG_STREAM_HEADERS,
      httpsAgent: PADANG_PANJANG_HTTPS_AGENT,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
