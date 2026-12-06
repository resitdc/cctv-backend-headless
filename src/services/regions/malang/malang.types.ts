export interface MalangCameraItem {
  id?: string;
  name?: string;
  stream_id?: string;
  address?: string | null;
  latitude?: string | number | null;
  longitude?: string | number | null;
  kecamatan_id?: string | number | null;
  status?: string | number | null;
  nama_kecamatan?: string | null;
}

export interface MalangCamerasResponse {
  msg_main?: {
    status?: boolean;
    msg?: string;
  };
  msg_detail?: {
    m_kecamatan_id?: string;
    list_data?: MalangCameraItem[];
  };
}
