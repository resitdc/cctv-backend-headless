export interface KlatenCameraGroup {
  id?: string | number;
  name?: string | null;
}

export interface KlatenCameraItem {
  id?: string | number;
  name?: string | null;
  url_stream?: string | null;
  description?: string | null;
  location?: string | null;
  latitude?: string | number | null;
  longitude?: string | number | null;
  camera_group?: KlatenCameraGroup | null;
}

export interface KlatenCamerasResponse {
  data?: KlatenCameraItem[];
  paging?: {
    page?: number;
    size?: number;
    total_item?: number;
    total_page?: number;
  };
}
