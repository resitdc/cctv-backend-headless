export const CIMAHI_REGION_CODE = "cimahi";
export const CIMAHI_REGION_NAME = "Kota Cimahi";
export const CIMAHI_SOURCE_PAGE_URL = "https://smartcity.cimahikota.go.id/cctv";
export const CIMAHI_ORIGIN_URL = "https://smartcity.cimahikota.go.id";
export const CIMAHI_API_ORIGIN_URL = "https://demo-cctv.cimahikota.go.id";
export const CIMAHI_API_URL =
  "https://demo-cctv.cimahikota.go.id/api/v1/channels";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const CIMAHI_API_HEADERS: Record<string, string> = {
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: CIMAHI_SOURCE_PAGE_URL,
  Origin: CIMAHI_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};

export const CIMAHI_STREAM_HEADERS: Record<string, string> = {
  Referer: CIMAHI_SOURCE_PAGE_URL,
  Origin: CIMAHI_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};
