export const BANDUNG_REGION_CODE = "bandung";
export const BANDUNG_REGION_NAME = "Kota Bandung";
export const BANDUNG_SOURCE_PAGE_URL = "https://pelindung.bandung.go.id/";
export const BANDUNG_ORIGIN_URL = "https://pelindung.bandung.go.id";
export const BANDUNG_API_URL = "https://pelindung.bandung.go.id:8443/api/cek";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const BANDUNG_API_HEADERS: Record<string, string> = {
  Accept: "*/*",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7,la;q=0.6",
  Referer: BANDUNG_SOURCE_PAGE_URL,
  Origin: BANDUNG_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};

export const BANDUNG_STREAM_HEADERS: Record<string, string> = {
  Referer: BANDUNG_SOURCE_PAGE_URL,
  Origin: BANDUNG_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};
