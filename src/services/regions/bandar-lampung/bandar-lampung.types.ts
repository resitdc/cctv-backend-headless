export interface BandarLampungRawCamera {
  id?: number | string;
  name?: string | null;
  category?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  address?: string | null;
  isHidden?: boolean | null;
  status?: string | null;
  streamUrl?: string | null;
  kelurahan?: {
    id?: number;
    name?: string | null;
    kecamatan?: {
      id?: number;
      name?: string | null;
    } | null;
  } | null;
}
