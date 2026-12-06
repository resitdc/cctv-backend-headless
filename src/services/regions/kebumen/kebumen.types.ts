export interface KebumenCctvItem {
  id?: string | number | null;
  nama?: string | null;
  lat?: string | number | null;
  long?: string | number | null;
  cctv_links?: string | null;
  cctv_links_hls?: string | null;
  cctv_links_mtx?: string | null;
  active?: string | number | boolean | null;
  akses_publik?: string | number | boolean | null;
  type?: string | null;
}
