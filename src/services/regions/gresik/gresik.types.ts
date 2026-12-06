export interface GresikMarkerItem {
  marker_id?: string;
  type?: string;
  kind?: string;
  name?: string;
  location_id?: string;
  location_name?: string | null;
  address?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  status?: string | null;
  thumbnail?: string | null;
}

export interface GresikMarkersResponse {
  mode?: string;
  markers?: GresikMarkerItem[];
}

export interface GresikStartStreamResponse {
  ok?: boolean;
  message?: string;
  hls_url?: string;
  mode?: string;
  stream_label?: string;
}
