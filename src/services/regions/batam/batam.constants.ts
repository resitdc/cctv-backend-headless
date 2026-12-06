export const BATAM_REGION_CODE = "batam";
export const BATAM_REGION_NAME = "Kota Batam";
export const BATAM_ORIGIN = "https://matanya.batam.go.id";
export const BATAM_SOURCE_PAGE_URL = `${BATAM_ORIGIN}/`;
export const BATAM_DETAIL_BASE_URL = `${BATAM_ORIGIN}/index.php/Streaming/live`;

export const BATAM_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const BATAM_PAGE_HEADERS: Record<string, string> = {
  "User-Agent": BATAM_USER_AGENT,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  Referer: BATAM_SOURCE_PAGE_URL,
  Origin: BATAM_ORIGIN,
};

export const BATAM_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": BATAM_USER_AGENT,
  Accept: "application/vnd.apple.mpegurl, application/x-mpegURL, */*",
  Referer: BATAM_SOURCE_PAGE_URL,
  Origin: BATAM_ORIGIN,
};
