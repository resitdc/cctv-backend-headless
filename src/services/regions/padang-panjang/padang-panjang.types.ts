export interface PadangPanjangLocation {
  id: number | string;
  lokasi_cctv?: string | null;
  latitude?: string | number | null;
  longitude?: string | number | null;
  total_kamera?: number | null;
}

export interface PadangPanjangApiResponse {
  data?: PadangPanjangLocation[];
  html?: string;
}
