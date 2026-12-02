export const SUMEDANG_REGION_CODE = "sumedang";
export const SUMEDANG_REGION_NAME = "Kabupaten Sumedang";
export const SUMEDANG_SOURCE_PAGE_URL = "https://atcs.sumedangkab.go.id/cctv";
export const SUMEDANG_ORIGIN_URL = "https://atcs.sumedangkab.go.id";
export const SUMEDANG_API_BASE_URL =
  "https://atcs.sumedangkab.go.id/api/v1/public";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const SUMEDANG_API_HEADERS: Record<string, string> = {
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: SUMEDANG_SOURCE_PAGE_URL,
  Origin: SUMEDANG_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};

export const SUMEDANG_STREAM_HEADERS: Record<string, string> = {
  Referer: SUMEDANG_SOURCE_PAGE_URL,
  Origin: SUMEDANG_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};
