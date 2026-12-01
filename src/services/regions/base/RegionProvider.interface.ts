import {
  CctvCamera,
  ClipOptions,
  MediaCaptureOutput,
  RegionInfo,
  ScreenshotOptions,
} from "@dataTypes/cctv.types";

/**
 * Contract that every regional CCTV provider module must implement.
 * Each region encapsulates its own upstream API, headers, URL normalization,
 * and capture strategy (HLS/ffmpeg, RTSP, headless browser, etc.).
 */
export interface IRegionProvider {
  readonly regionCode: string;
  readonly regionName: string;
  readonly sourceUrl: string;

  getRegionInfo(): RegionInfo;
  listCameras(forceRefresh?: boolean): Promise<CctvCamera[]>;
  getCameraById(cameraId: string): Promise<CctvCamera | null>;
  captureScreenshot(
    camera: CctvCamera,
    options?: ScreenshotOptions
  ): Promise<MediaCaptureOutput>;
  captureClip(
    camera: CctvCamera,
    options?: ClipOptions
  ): Promise<MediaCaptureOutput>;
}
