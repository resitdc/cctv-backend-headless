export interface TasikmalayaKabCctvItem {
  id: number;
  uuid: string;
  name: string;
  slug: string;
  category?: string;
  mediamtx_path: string;
  stream_type?: string;
  latitude: string | number | null;
  longitude: string | number | null;
  address?: string | null;
  thumbnail_url?: string | null;
  is_active?: boolean;
  is_online?: boolean;
}
