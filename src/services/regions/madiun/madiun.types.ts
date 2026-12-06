export interface MadiunRawLocation {
  id: number | string;
  name?: string | null;
  address?: string | null;
  cameras?: MadiunRawCamera[];
}

export interface MadiunRawCamera {
  id: number | string;
  code?: string | null;
  name?: string | null;
  location_id?: number | string | null;
  ping?: boolean | number | null;
  ws_streamer?: string | null;
}
