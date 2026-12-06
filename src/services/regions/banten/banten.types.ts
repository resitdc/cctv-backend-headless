export interface BantenRawPosition {
  lat?: number | string | null;
  lng?: number | string | null;
}

export interface BantenRawStatus {
  color?: string | null;
  text?: string | null;
}

export interface BantenRawCameraItem {
  id?: string | number | null;
  name?: string | null;
  address?: string | null;
  area?: string | null;
  lastCapture?: string | null;
  position?: BantenRawPosition | null;
  status?: BantenRawStatus | string | null;
  kondisi?: string | null;
}
