export interface BandaAcehRawCameraItem {
  id?: number | string | null;
  region?: string | null;
  name?: string | null;
  address?: string | null;
  pengelola?: string | null;
  url?: string | null;
  longitude?: number | string | null;
  latitude?: number | string | null;
  is_active?: boolean | number | null;
}

export interface BandaAcehApiResponse {
  success?: boolean;
  data?: BandaAcehRawCameraItem[];
  message?: string;
}
