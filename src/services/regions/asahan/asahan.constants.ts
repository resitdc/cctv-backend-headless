export const ASAHAN_REGION_CODE = "asahan";
export const ASAHAN_REGION_NAME = "Kabupaten Asahan";
export const ASAHAN_ORIGIN = "https://cctv.asahankab.go.id";
export const ASAHAN_SOURCE_PAGE_URL = `${ASAHAN_ORIGIN}/`;

export const ASAHAN_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const ASAHAN_PAGE_HEADERS: Record<string, string> = {
  "User-Agent": ASAHAN_USER_AGENT,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  Referer: ASAHAN_SOURCE_PAGE_URL,
  Origin: ASAHAN_ORIGIN,
};

export const ASAHAN_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": ASAHAN_USER_AGENT,
  Accept: "application/vnd.apple.mpegurl, application/x-mpegURL, */*",
  Referer: ASAHAN_SOURCE_PAGE_URL,
  Origin: ASAHAN_ORIGIN,
};
