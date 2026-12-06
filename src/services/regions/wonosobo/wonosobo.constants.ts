export const WONOSOBO_REGION_CODE = "wonosobo";
export const WONOSOBO_REGION_NAME = "Kabupaten Wonosobo";
export const WONOSOBO_ORIGIN_URL = "https://cctv.wonosobokab.go.id";
export const WONOSOBO_SOURCE_PAGE_URL = `${WONOSOBO_ORIGIN_URL}/`;
export const WONOSOBO_API_URL = `${WONOSOBO_ORIGIN_URL}/api/cctvs`;

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const WONOSOBO_API_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: WONOSOBO_SOURCE_PAGE_URL,
  Origin: WONOSOBO_ORIGIN_URL,
};

export const WONOSOBO_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "*/*",
  Referer: WONOSOBO_SOURCE_PAGE_URL,
  Origin: WONOSOBO_ORIGIN_URL,
};
