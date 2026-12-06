export interface WonosoboCctvItem {
  id: number | string;
  location_id?: number | string | null;
  name?: string | null;
  location?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  stream_url?: string | null;
  native_stream_url?: string | null;
  is_active?: boolean | number | null;
}

export interface WonosoboCctvMeta {
  current_page?: number;
  last_page?: number;
  per_page?: number;
  total?: number;
}

export interface WonosoboCctvApiResponse {
  data?: WonosoboCctvItem[];
  meta?: WonosoboCctvMeta;
}
