export const SUKOHARJO_REGION_CODE = "sukoharjo";
export const SUKOHARJO_REGION_NAME = "Kabupaten Sukoharjo";
export const SUKOHARJO_ORIGIN_URL = "https://cctv-dishub.sukoharjokab.go.id";
export const SUKOHARJO_SOURCE_PAGE_URL = `${SUKOHARJO_ORIGIN_URL}/`;
export const SUKOHARJO_TOKEN_URL = `${SUKOHARJO_ORIGIN_URL}/cctv/stream-token`;
export const SUKOHARJO_DEFAULT_ZM_STREAM_BASE =
  "https://zmcctv.sukoharjokab.go.id/zm/cgi-bin/nph-zms";

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const SUKOHARJO_PAGE_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
};

export const SUKOHARJO_API_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: SUKOHARJO_SOURCE_PAGE_URL,
  Origin: SUKOHARJO_ORIGIN_URL,
};

export const SUKOHARJO_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
  Referer: SUKOHARJO_SOURCE_PAGE_URL,
  Origin: SUKOHARJO_ORIGIN_URL,
};
