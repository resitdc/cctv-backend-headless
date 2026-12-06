export interface BpjtRawCamera {
  id?: string | number;
  unique_id?: string | null;
  id_ruas?: string | null;
  nama_ruas?: string | null;
  nama_segment?: string | null;
  nama_km?: string | null;
  bujt?: string | null;
  protocol?: string | null;
  status?: string | null;
  lat?: string | number | null;
  lon?: string | number | null;
  stream?: string | null;
  streamhls?: string | null;
}

export type BpjtAllStreamsMap = Record<string, BpjtRawCamera[]>;
