export interface RembangRawCameraItem {
  uuid?: string | null;
  name?: string | null;
  coordinate?: string | null;
  image_preview?: string | null;
  creator?: string | null;
  creator_support?: string | null;
  description?: string | null;
  is_online?: number | string | boolean | null;
  is_active?: number | string | boolean | null;
}

export interface RembangApiResponse {
  status?: number | string | boolean;
  data?: RembangRawCameraItem[];
}
