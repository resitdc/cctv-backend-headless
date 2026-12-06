export interface PalembangRawCamera {
  _id: string;
  cctv_id?: string | null;
  cctv_title?: string | null;
  cctv_desc?: string | null;
  cctv_category?: string | null;
  cctv_scope?: string | null;
  cctv_status?: string | null;
  is_online?: boolean | null;
  playback_available?: boolean | null;
  cctv_opd?: {
    _id?: string;
    nama_opd?: string | null;
  } | null;
  location?: {
    type?: string;
    coordinates?: [number, number] | number[];
  } | null;
  kecamatan?: {
    namaKecamatan?: string | null;
  } | null;
  kelurahan?: {
    namaKelurahan?: string | null;
  } | null;
}

export interface PalembangApiResponse {
  status?: string;
  data?: PalembangRawCamera[];
}
