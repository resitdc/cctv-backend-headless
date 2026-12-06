export interface KuninganLocation {
  id?: number;
  nama?: string | null;
}

export interface KuninganCameraItem {
  id: number | string;
  name: string;
  slug?: string | null;
  lat?: string | number | null;
  lng?: string | number | null;
  location?: KuninganLocation | null;
}
