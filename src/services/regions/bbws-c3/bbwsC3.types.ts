export interface BbwsC3RawMarkerItem {
  id?: string | null;
  type?: string | null;
  name?: string | null;
  watershedName?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  deviceStatus?: string | null;
}

export interface BbwsC3RawCctvItem {
  id?: string | null;
  organizationCode?: string | null;
  name?: string | null;
  url?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  stationId?: string | null;
}
