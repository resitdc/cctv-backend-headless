export const GRESIK_REGION_CODE = "gresik";
export const GRESIK_REGION_NAME = "Kabupaten Gresik";
export const GRESIK_SOURCE_PAGE_URL = "https://cctvkanjeng.gresikkab.go.id/";
export const GRESIK_ORIGIN_URL = "https://cctvkanjeng.gresikkab.go.id";
export const GRESIK_API_BASE_URL =
  "https://cctvkanjeng.gresikkab.go.id/api/v1/public";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const GRESIK_API_HEADERS: Record<string, string> = {
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: GRESIK_SOURCE_PAGE_URL,
  Origin: GRESIK_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};

export const GRESIK_STREAM_HEADERS: Record<string, string> = {
  Referer: GRESIK_SOURCE_PAGE_URL,
  Origin: GRESIK_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};
