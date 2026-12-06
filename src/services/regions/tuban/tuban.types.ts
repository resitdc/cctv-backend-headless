export interface TubanFeatureProperties {
  id?: number | string;
  name?: string | null;
  lokasi?: string | null;
  desa?: string | null;
  kecamatan?: string | null;
  lat?: number | string | null;
  lng?: number | string | null;
  status?: string | null;
  stream_url?: string | null;
}

export interface TubanGeoJsonFeature {
  type?: string;
  id?: number | string;
  geometry?: {
    type?: string;
    coordinates?: [number, number];
  };
  properties?: TubanFeatureProperties;
}

export interface TubanGeometriesResponse {
  aktif?: number;
  features?: TubanGeoJsonFeature[];
}

export interface TubanStreamTokenResponse {
  expires_in?: number;
  stream_url?: string;
  whep_url?: string;
}
