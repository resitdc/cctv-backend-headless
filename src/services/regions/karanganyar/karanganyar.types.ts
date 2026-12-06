export interface KaranganyarKoordinat {
  lat?: number | string | null;
  lng?: number | string | null;
  altitude_m?: number | null;
}

export interface KaranganyarStreamInfo {
  hls_url?: string | null;
  webrtc_url?: string | null;
  codec?: string | null;
  resolution?: string | null;
  fps?: number | null;
}

export interface KaranganyarCctvItem {
  id?: string | number | null;
  slug?: string | null;
  nama?: string | null;
  nama_pendek?: string | null;
  wilayah?: string | null;
  instansi?: string | null;
  koordinat?: KaranganyarKoordinat | null;
  stream?: KaranganyarStreamInfo | null;
  status?: string | null;
  deskripsi?: string | null;
}
