export interface BondowosoServiceItem {
  id?: number | string | null;
  nama_layanan?: string | null;
  deskripsi?: string | null;
  link_layanan?: string | null;
  latlong?: string | null;
  is_active?: number | boolean | null;
  nama_opd?: string | null;
}

export interface BondowosoApiResponse {
  response?: {
    data?: BondowosoServiceItem[];
  };
}
