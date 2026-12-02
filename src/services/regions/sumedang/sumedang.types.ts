export interface SumedangCameraItem {
  slug: string;
  name: string;
  location_name: string | null;
  location_slug: string | null;
  latitude: number | string | null;
  longitude: number | string | null;
  camera_status: string | null;
  status_checked_at: string | null;
  thumbnail_url: string | null;
}

export interface SumedangListResponse {
  items: SumedangCameraItem[];
  page: number;
  page_size: number;
  total: number;
}

export interface SumedangCameraDetail extends SumedangCameraItem {
  standby_playlist?: string | null;
}

export interface SumedangStreamSessionResponse {
  id: string;
  protocol: string;
  expires_at: string;
  playback_url: string;
}
