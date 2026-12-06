export interface IndramayuNestedRef {
  id?: number | string | null;
  name?: string | null;
  code?: string | null;
}

export interface IndramayuStreamItem {
  id?: number | string | null;
  name?: string | null;
  code?: string | null;
  hls_url?: string | null;
  mediamtx_path?: string | null;
  enabled?: boolean | number | null;
  location?: string | null;
  group?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  kecamatan?: IndramayuNestedRef | null;
  category?: IndramayuNestedRef | null;
  manager?: IndramayuNestedRef | null;
}
