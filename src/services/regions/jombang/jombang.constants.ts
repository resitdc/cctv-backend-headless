export const JOMBANG_REGION_CODE = "jombang";
export const JOMBANG_REGION_NAME = "Kabupaten Jombang";
export const JOMBANG_SOURCE_PAGE_URL = "https://cctv.jombangkab.go.id/v2/";
export const JOMBANG_ORIGIN_URL = "https://cctv.jombangkab.go.id";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const JOMBANG_PAGE_HEADERS: Record<string, string> = {
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: JOMBANG_SOURCE_PAGE_URL,
  Origin: JOMBANG_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};

export const JOMBANG_STREAM_HEADERS: Record<string, string> = {
  Referer: JOMBANG_SOURCE_PAGE_URL,
  Origin: JOMBANG_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};
