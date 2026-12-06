export interface SukoharjoTitikItem {
  id?: number | string | null;
  nama?: string | null;
  slug?: string | null;
  lat?: number | string | null;
  lng?: number | string | null;
  youtube?: string | null;
  twitch?: string | null;
}

export interface SukoharjoPemutarConfig {
  stream?: string | null;
  token?: string | null;
  maxfps?: number | null;
  lebar?: number | null;
}

export interface SukoharjoEmbeddedData {
  titik?: SukoharjoTitikItem[];
  pemutar?: SukoharjoPemutarConfig;
}

export interface SukoharjoStreamTokenResponse {
  token?: string | null;
}
