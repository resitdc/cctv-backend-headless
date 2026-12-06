export interface BantulCctvItem {
  id_cctv?: string | number | null;
  cctv_tag?: string | null;
  tempat?: string | null;
  link_url?: string | null;
  alamat_cctv?: string | null;
  lat?: string | number | null;
  long?: string | number | null;
  img_path?: string | null;
  publish_st?: string | null;
  status_st?: string | null;
}

export interface BantulCctvApiResponse {
  status?: boolean | string;
  message?: string;
  data?: BantulCctvItem[];
}
