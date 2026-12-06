export interface SemarangCameraLink {
  id?: number | string;
  name?: string | null;
  owner_name?: string | null;
  url?: string | null;
  status?: number | string | null;
  is_preview?: number | string | null;
}

export interface SemarangLocationItem {
  cctv_id?: number | string;
  owner_name?: string | null;
  lat?: string | number | null;
  lng?: string | number | null;
  links?: SemarangCameraLink[];
}
