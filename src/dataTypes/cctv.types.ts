export type ScreenshotFormat = "jpeg" | "png" | "webp";
export type CaptureOutputMode = "binary" | "base64" | "json";

export interface CctvCamera {
  id: string;
  region: string;
  name: string;
  lat: number | null;
  lng: number | null;
  streamUrl: string;
  sourcePageUrl: string;
  agency?: string;
  raw?: Record<string, unknown>;
}

export interface CctvCameraWithDistance extends CctvCamera {
  distanceKm: number;
}

export interface RegionInfo {
  code: string;
  name: string;
  sourceUrl: string;
}

export interface ScreenshotOptions {
  format?: ScreenshotFormat;
  width?: number;
}

export interface ClipOptions {
  durationSeconds?: number;
  width?: number;
}

export interface MediaCaptureOutput {
  buffer: Buffer;
  mimeType: string;
  extension: string;
  sizeBytes: number;
  capturedAt: string;
  durationSeconds?: number;
}

export interface FindCamerasOptions {
  region: string;
  page: number;
  limit: number;
  search?: string;
  agency?: string;
  refresh?: boolean;
}

export interface FindNearestCamerasOptions {
  region: string;
  lat: number;
  lng: number;
  limit: number;
  search?: string;
  refresh?: boolean;
}
