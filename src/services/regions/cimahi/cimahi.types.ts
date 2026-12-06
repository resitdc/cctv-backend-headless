export interface CimahiChannelItem {
  channel: number;
  name: string;
  location?: string | null;
  is_active?: number;
  embed_url?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
}
