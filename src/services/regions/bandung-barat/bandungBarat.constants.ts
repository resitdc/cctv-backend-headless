export const BANDUNG_BARAT_REGION_CODE = "bandung-barat";
export const BANDUNG_BARAT_REGION_NAME = "Kabupaten Bandung Barat";
export const BANDUNG_BARAT_SOURCE_PAGE_URL = "https://atcs.bandungbaratkab.go.id/";
export const BANDUNG_BARAT_ORIGIN_URL = "https://atcs.bandungbaratkab.go.id";
export const BANDUNG_BARAT_API_URL = "https://atcs.bandungbaratkab.go.id/get-cctv";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const BANDUNG_BARAT_API_HEADERS: Record<string, string> = {
  Accept: "application/json, text/javascript, */*; q=0.01",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7,la;q=0.6",
  "X-Requested-With": "XMLHttpRequest",
  Referer: BANDUNG_BARAT_SOURCE_PAGE_URL,
  Origin: BANDUNG_BARAT_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};

export const BANDUNG_BARAT_STREAM_HEADERS: Record<string, string> = {
  Referer: BANDUNG_BARAT_SOURCE_PAGE_URL,
  Origin: BANDUNG_BARAT_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};
