export const SOLOK_REGION_CODE = "solok";
export const SOLOK_REGION_NAME = "Kota Solok";
export const SOLOK_ORIGIN = "https://kominfo.solokkota.go.id";
export const SOLOK_SOURCE_PAGE_URL = `${SOLOK_ORIGIN}/showcctv`;

export const SOLOK_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const SOLOK_PAGE_HEADERS: Record<string, string> = {
  "User-Agent": SOLOK_USER_AGENT,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  Referer: SOLOK_SOURCE_PAGE_URL,
  Origin: SOLOK_ORIGIN,
};

export const SOLOK_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": SOLOK_USER_AGENT,
  Accept: "application/vnd.apple.mpegurl, application/x-mpegURL, */*",
  Referer: SOLOK_SOURCE_PAGE_URL,
  Origin: SOLOK_ORIGIN,
};
