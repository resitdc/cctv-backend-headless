export const GARUT_REGION_CODE = "garut";
export const GARUT_REGION_NAME = "Kabupaten Garut";
export const GARUT_SOURCE_PAGE_URL = "https://www.garutkab.go.id/cctv-secondary";
export const GARUT_ORIGIN_URL = "https://www.garutkab.go.id";
export const GARUT_API_URL = "https://api.garutkab.go.id/api/cctv";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const GARUT_API_HEADERS: Record<string, string> = {
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: GARUT_SOURCE_PAGE_URL,
  Origin: GARUT_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};

export const GARUT_STREAM_HEADERS: Record<string, string> = {
  Referer: GARUT_SOURCE_PAGE_URL,
  Origin: GARUT_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};
