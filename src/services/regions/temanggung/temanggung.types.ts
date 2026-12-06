export interface TemanggungRawCameraItem {
  id?: string | number | null;
  name?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  status?: string | null;
}

export interface TemanggungMapApiResponse {
  data?: TemanggungRawCameraItem[];
}
