export interface SitubondoCameraItem {
  id?: number | string;
  nama?: string | null;
  monitor?: string | number | null;
  latitude?: string | number | null;
  longitude?: string | number | null;
  owner?: string | null;
  server?: number | string | null;
}

export interface SitubondoStreamTokenResponse {
  url?: string;
  expires_in?: number;
}
