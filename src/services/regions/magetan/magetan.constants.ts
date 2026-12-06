export const MAGETAN_REGION_CODE = "magetan";
export const MAGETAN_REGION_NAME = "Kabupaten Magetan";
export const MAGETAN_ORIGIN = "https://cctv.saranganvision.com";
export const MAGETAN_SOURCE_PAGE_URL = `${MAGETAN_ORIGIN}/`;

export const MAGETAN_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const MAGETAN_PAGE_HEADERS: Record<string, string> = {
  "User-Agent": MAGETAN_USER_AGENT,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  Referer: MAGETAN_SOURCE_PAGE_URL,
  Origin: MAGETAN_ORIGIN,
};

export const MAGETAN_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": MAGETAN_USER_AGENT,
  Accept: "application/vnd.apple.mpegurl, application/x-mpegURL, */*",
  Referer: MAGETAN_SOURCE_PAGE_URL,
  Origin: MAGETAN_ORIGIN,
};
