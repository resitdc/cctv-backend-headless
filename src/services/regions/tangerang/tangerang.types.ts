export interface TangerangPosdugaFeature {
  type: string;
  data: {
    id: string;
    jenis?: string;
    lokasi?: string;
    foto?: string | null;
    online?: number;
    status?: string | null;
    tinggi_air?: string | null;
    waktu?: string | null;
  };
  geometry?: {
    type: string;
    coordinates?: [string | number, string | number];
  };
}

export interface TangerangPosdugaListResponse {
  data?: {
    lokasi_map?: TangerangPosdugaFeature[];
  };
}

export interface TangerangPosdugaDetailResponse {
  data?: {
    lokasi?: {
      id: string;
      nama?: string;
      lat?: string | number | null;
      long?: string | number | null;
      status?: number;
      cctv_live?: boolean;
      cctv_hls?: string | null;
      kelurahan?: {
        nama?: string | null;
      } | null;
    };
  };
}
