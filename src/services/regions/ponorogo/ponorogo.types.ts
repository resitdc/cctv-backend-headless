export interface PonorogoCameraItem {
  slug?: string;
  name?: string | null;
  location?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  status?: string | null;
  device_status?: string | null;
  channel?: number | string | null;
  codec?: string | null;
}

export interface PonorogoCamerasResponse {
  data?: PonorogoCameraItem[];
  meta?: {
    total?: number;
  };
}

export interface PonorogoStreamTokenResponse {
  data?: {
    stream_url?: string;
    mode?: string;
    expires_at?: string;
  };
}
