export interface GroboganCameraItem {
  id?: string | number | null;
  name?: string | null;
  location?: string | null;
  type?: string | null;
  status?: string | null;
  lat?: number | string | null;
  lng?: number | string | null;
  videoSource?: string | null;
  videoType?: string | null;
  description?: string | null;
}

export interface GroboganApiResponse {
  success?: boolean;
  data?: GroboganCameraItem[];
}

export interface GroboganConfigResponse {
  apiKey?: string | null;
}
