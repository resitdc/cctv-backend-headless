export const TUBAN_REGION_CODE = "tuban";
export const TUBAN_REGION_NAME = "Kabupaten Tuban";
export const TUBAN_SOURCE_PAGE_URL = "https://cctv.tubankab.go.id/";
export const TUBAN_ORIGIN_URL = "https://cctv.tubankab.go.id";
export const TUBAN_GEOMETRIES_API_URL =
  "https://cctv.tubankab.go.id/api/geometries";
export const TUBAN_STREAM_TOKEN_BASE_URL =
  "https://cctv.tubankab.go.id/api/stream-token";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const TUBAN_API_HEADERS: Record<string, string> = {
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: TUBAN_SOURCE_PAGE_URL,
  Origin: TUBAN_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};

export const TUBAN_STREAM_HEADERS: Record<string, string> = {
  Referer: TUBAN_SOURCE_PAGE_URL,
  Origin: TUBAN_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};
