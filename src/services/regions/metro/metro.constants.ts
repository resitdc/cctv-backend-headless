export const METRO_REGION_CODE = "metro";
export const METRO_REGION_NAME = "Kota Metro";
export const METRO_ORIGIN = "https://metromaps.metrokota.go.id";
export const METRO_SOURCE_PAGE_URL = `${METRO_ORIGIN}/map`;
export const METRO_SPLASH_URL = `${METRO_ORIGIN}/`;
export const METRO_SET_SESSION_URL = `${METRO_ORIGIN}/set-session`;
export const METRO_STREAM_RESOLVER_BASE_URL = `${METRO_ORIGIN}/cctv/stream`;

export const METRO_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const METRO_PAGE_HEADERS: Record<string, string> = {
  "User-Agent": METRO_USER_AGENT,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  Referer: METRO_SPLASH_URL,
  Origin: METRO_ORIGIN,
};

export const METRO_API_HEADERS: Record<string, string> = {
  "User-Agent": METRO_USER_AGENT,
  Accept: "application/json, text/plain, */*",
  "X-Requested-With": "XMLHttpRequest",
  Referer: METRO_SOURCE_PAGE_URL,
  Origin: METRO_ORIGIN,
};

export const METRO_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": METRO_USER_AGENT,
  Accept: "application/vnd.apple.mpegurl, application/x-mpegURL, */*",
  Referer: `${METRO_ORIGIN}/`,
  Origin: METRO_ORIGIN,
};
