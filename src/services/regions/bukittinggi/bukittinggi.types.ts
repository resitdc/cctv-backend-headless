export interface BukittinggiRawCamera {
  id_lokasi?: number | string;
  nama_kamera?: string | null;
  stream_url?: string | null;
  snapshot_url?: string | null;
}

export interface BukittinggiRawLocation {
  id: number | string;
  nama_lokasi?: string | null;
  latitude?: string | number | null;
  longitude?: string | number | null;
  listCamera?: BukittinggiRawCamera[] | null;
}
