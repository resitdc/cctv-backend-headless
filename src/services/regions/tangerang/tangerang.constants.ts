export const TANGERANG_REGION_CODE = "tangerang";
export const TANGERANG_REGION_NAME = "Kota Tangerang";
export const TANGERANG_SOURCE_PAGE_URL = "https://sipantau.dpuprkotang.info/";
export const TANGERANG_ORIGIN_URL = "https://sipantau.dpuprkotang.info";
export const TANGERANG_API_BASE_URL = "https://api.dpuprkotang.info/nuxt";
export const TANGERANG_CCTV_ORIGIN_URL = "https://cctv.dpuprkotang.info";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const TANGERANG_API_HEADERS: Record<string, string> = {
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: TANGERANG_SOURCE_PAGE_URL,
  Origin: TANGERANG_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};

export const TANGERANG_STREAM_HEADERS: Record<string, string> = {
  Referer: TANGERANG_SOURCE_PAGE_URL,
  Origin: TANGERANG_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};
