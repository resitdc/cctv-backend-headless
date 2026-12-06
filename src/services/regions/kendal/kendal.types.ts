export interface KendalCameraHealth {
  camera_id?: string | null;
  status?: string | null;
  last_checked?: string | null;
  response_time_ms?: number | null;
  message?: string | null;
}

export interface KendalCameraItem {
  id?: string | null;
  name?: string | null;
  location?: string | null;
  type?: string | null;
  stream_url?: string | null;
  health?: KendalCameraHealth | null;
}

export interface KendalHealthApiResponse {
  total?: number;
  online?: number;
  offline?: number;
  cameras?: KendalCameraItem[];
}
