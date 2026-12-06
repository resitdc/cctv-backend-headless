export interface AcehTengahRawCameraItem {
  id?: number | string | null;
  name?: string | null;
  slug?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  is_active?: boolean | number | null;
  last_online_at?: string | null;
  brand?: string | null;
}

export interface AcehTengahInertiaPage {
  props?: {
    cctvs?: AcehTengahRawCameraItem[];
  };
}
