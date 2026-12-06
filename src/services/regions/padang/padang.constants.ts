export const PADANG_REGION_CODE = "padang";
export const PADANG_REGION_NAME = "Kota Padang";
export const PADANG_ORIGIN = "https://streamcctv.padang.go.id";
export const PADANG_SOURCE_PAGE_URL = `${PADANG_ORIGIN}/`;

export const PADANG_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const PADANG_PAGE_HEADERS: Record<string, string> = {
  "User-Agent": PADANG_USER_AGENT,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  Referer: PADANG_SOURCE_PAGE_URL,
  Origin: PADANG_ORIGIN,
};

export const PADANG_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": PADANG_USER_AGENT,
  Accept: "application/vnd.apple.mpegurl, application/x-mpegURL, */*",
  Referer: PADANG_SOURCE_PAGE_URL,
  Origin: PADANG_ORIGIN,
};
