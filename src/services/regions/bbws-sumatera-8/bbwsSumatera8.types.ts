export interface BbwsSum8NoteCamera {
  id?: number | string | null;
  project?: string | null;
  site?: string | null;
  name?: string | null;
  stream?: string | null;
  m3u8Stream?: string | null;
}

export interface BbwsSum8StationItem {
  id?: number | string | null;
  station_name?: string | null;
  station_type?: number | null;
  provinsi?: number | null;
  location?: string | null;
  sungai?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  maintenance?: boolean | null;
  note?: string | null;
}

export interface BbwsSum8BalaiBucket {
  station_data?: BbwsSum8StationItem[];
}
