import cctvListCache from "@cache/cctvList.cache";
import {
  CctvCamera,
  ClipOptions,
  MediaCaptureOutput,
  RegionInfo,
  ScreenshotOptions,
} from "@dataTypes/cctv.types";
import { BadRequestError } from "@utils/errors";
import {
  captureStreamClip,
  captureStreamScreenshot,
} from "@utils/mediaCapture";
import { IRegionProvider } from "../base/RegionProvider.interface";
import {
  TRENGGALEK_CAMERA_SEEDS,
  TRENGGALEK_REGION_CODE,
  TRENGGALEK_REGION_NAME,
  TRENGGALEK_SOURCE_PAGE_URL,
  TRENGGALEK_STREAM_HEADERS,
} from "./trenggalek.constants";
import { mapTrenggalekCamera } from "./trenggalek.helpers";

export class TrenggalekRegionService implements IRegionProvider {
  readonly regionCode = TRENGGALEK_REGION_CODE;
  readonly regionName = TRENGGALEK_REGION_NAME;
  readonly sourceUrl = TRENGGALEK_SOURCE_PAGE_URL;

  getRegionInfo(): RegionInfo {
    return {
      code: this.regionCode,
      name: this.regionName,
      sourceUrl: this.sourceUrl,
    };
  }

  async listCameras(forceRefresh = false): Promise<CctvCamera[]> {
    return cctvListCache.getOrLoad(this.regionCode, forceRefresh, async () => {
      return TRENGGALEK_CAMERA_SEEDS.map(mapTrenggalekCamera);
    });
  }

  async getCameraById(cameraId: string): Promise<CctvCamera | null> {
    const cameras = await this.listCameras(false);
    return cameras.find((cam) => cam.id === cameraId) || null;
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

    return captureStreamScreenshot({
      streamUrl: camera.streamUrl,
      headers: TRENGGALEK_STREAM_HEADERS,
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

    return captureStreamClip({
      streamUrl: camera.streamUrl,
      headers: TRENGGALEK_STREAM_HEADERS,
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
