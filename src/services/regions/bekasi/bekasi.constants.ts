export const BEKASI_REGION_CODE = "bekasi";
export const BEKASI_REGION_NAME = "Kota Bekasi";
export const BEKASI_SOURCE_PAGE_URL = "https://bekasikota.go.id/cctv";
export const BEKASI_ORIGIN_URL = "https://bekasikota.go.id";
export const BEKASI_API_URL = "https://bekasikota.go.id/api/cctv";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const BEKASI_API_HEADERS: Record<string, string> = {
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: BEKASI_SOURCE_PAGE_URL,
  Origin: BEKASI_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};

export const BEKASI_STREAM_HEADERS: Record<string, string> = {
  Referer: BEKASI_SOURCE_PAGE_URL,
  Origin: BEKASI_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};
