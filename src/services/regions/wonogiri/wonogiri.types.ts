export interface WonogiriMapFields {
  nama?: string | null;
  alamat?: string | null;
  deskripsi?: string | null;
  website?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
}

export interface WonogiriMapItem {
  pk?: number | string | null;
  fields?: WonogiriMapFields | null;
}
