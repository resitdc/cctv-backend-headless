export interface DemakCameraItem {
  id?: number | string | null;
  slug?: string | null;
  name?: string | null;
  display_name?: string | null;
  district_name?: string | null;
  status?: string | null;
  location?: string | null;
  location_name?: string | null;
  lat?: number | string | null;
  lng?: number | string | null;
  thumbnail_url?: string | null;
  has_live?: boolean | null;
  player_url?: string | null;
  player_type?: string | null;
}

export interface DemakMapConfig {
  cameras?: DemakCameraItem[];
}
