export const PEMALANG_REGION_CODE = "pemalang";
export const PEMALANG_REGION_NAME = "Kabupaten Pemalang";
export const PEMALANG_ORIGIN_URL = "https://cctv.pemalangkab.go.id";
export const PEMALANG_SOURCE_PAGE_URL = `${PEMALANG_ORIGIN_URL}/`;

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const PEMALANG_PAGE_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "*/*",
  Referer: PEMALANG_SOURCE_PAGE_URL,
};

export const PEMALANG_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "*/*",
  Referer: PEMALANG_SOURCE_PAGE_URL,
  Origin: PEMALANG_ORIGIN_URL,
};
