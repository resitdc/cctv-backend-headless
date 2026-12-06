export interface MojokertoKabCameraItem {
  id?: string;
  nama?: string | null;
  persimpangan?: string | null;
  persimpanganArah?: string | null;
  lat?: string | number | null;
  lng?: string | number | null;
  cctv?: string | null;
  merk?: string | null;
  tipe?: string | null;
  jenisCctv?: string | null;
}

export interface MojokertoKabAllCctvResponse {
  data?: MojokertoKabCameraItem[];
}
