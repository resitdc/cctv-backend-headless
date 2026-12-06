export const BENGKULU_REGION_CODE = "bengkulu";
export const BENGKULU_REGION_NAME = "Kota Bengkulu";
export const BENGKULU_ORIGIN = "https://cctv.bengkulukota.go.id";
export const BENGKULU_SOURCE_PAGE_URL = `${BENGKULU_ORIGIN}/`;
export const BENGKULU_API_URL = `${BENGKULU_ORIGIN}/api/cctv`;

export const BENGKULU_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const BENGKULU_API_HEADERS: Record<string, string> = {
  "User-Agent": BENGKULU_USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: BENGKULU_SOURCE_PAGE_URL,
  Origin: BENGKULU_ORIGIN,
};

export const BENGKULU_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": BENGKULU_USER_AGENT,
  Accept: "application/vnd.apple.mpegurl, application/x-mpegURL, */*",
  Referer: BENGKULU_SOURCE_PAGE_URL,
  Origin: BENGKULU_ORIGIN,
};
