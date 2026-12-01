export interface AtcsBandungBaratItem {
  nama_cctv: string;
  alias: string;
  koordinat: string;
  link: string;
}

export interface AtcsBandungBaratApiResponse {
  status: string;
  data: AtcsBandungBaratItem[];
}
