export interface BengkuluRawCameraSource {
  id?: number | string | null;
  name?: string | null;
  label?: string | null;
  cam?: string | null;
  stream?: string | null;
  hls?: string | null;
  hls_ts?: string | null;
  hls_proxy?: string | null;
  status?: string | null;
}

export interface BengkuluRawLocationGroup {
  name?: string | null;
  lat?: number | string | null;
  lng?: number | string | null;
  sources?: BengkuluRawCameraSource[];
}
