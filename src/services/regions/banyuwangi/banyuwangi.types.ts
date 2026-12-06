export interface BanyuwangiRawLocation {
  id?: number | string | null;
  name?: string | null;
  address?: string | null;
  district?: string | null;
  village?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
}

export interface BanyuwangiRawCategory {
  id?: number | string | null;
  name?: string | null;
}

export interface BanyuwangiRawCameraItem {
  id?: number | string | null;
  code?: string | null;
  name?: string | null;
  public_enabled?: boolean | null;
  status?: string | null;
  stream_mode?: string | null;
  location?: BanyuwangiRawLocation | null;
  category?: BanyuwangiRawCategory | null;
}

export interface BanyuwangiPlaybackSessionResponse {
  camera_id?: number | string;
  expires_in?: number;
  playlist?: string;
}
