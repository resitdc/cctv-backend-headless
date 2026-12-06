export interface BangkaBelitungRawCctvItem {
  id?: string | null;
  organizationCode?: string | null;
  name?: string | null;
  url?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  note?: string | null;
  updatedAt?: string | null;
  stationId?: string | null;
  address?: string | null;
}

export interface BangkaBelitungRawMarkerItem {
  id?: string | null;
  type?: string | null;
  name?: string | null;
  watershedName?: string | null;
  deviceStatus?: string | null;
  lastReading?: string | null;
}
