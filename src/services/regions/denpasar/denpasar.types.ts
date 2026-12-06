export interface DenpasarDeviceItem {
  id_lokasi?: number | string | null;
  nama?: string | null;
  nama_alias?: string | null;
  name_proxy_cam?: string | null;
  url_proxy_hls?: string | null;
  is_active?: boolean | number | null;
}

export interface DenpasarLocationItem {
  id_lokasi?: number | string | null;
  nama_lokasi?: string | null;
  ket_lokasi?: string | null;
  lat_lokasi?: number | string | null;
  lon_lokasi?: number | string | null;
  is_active?: boolean | number | null;
  tb_device_lokasi?: DenpasarDeviceItem[];
}

export interface DenpasarApiMeta {
  pages?: number;
  paginate?: number;
  total?: number;
}

export interface DenpasarDeviceApiResponse {
  success?: boolean;
  message?: string;
  data?: DenpasarLocationItem[];
  meta?: DenpasarApiMeta;
}
