export const BINAMARGA_REGION_CODE = "binamarga-nontol";
export const BINAMARGA_REGION_NAME = "Bina Marga Jalan Non-Tol Nasional";
export const BINAMARGA_ORIGIN = "https://binamarga.pu.go.id";
export const BINAMARGA_SOURCE_PAGE_URL = `${BINAMARGA_ORIGIN}/cctv-non-tol/`;

export const BINAMARGA_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const BINAMARGA_PAGE_HEADERS: Record<string, string> = {
  "User-Agent": BINAMARGA_USER_AGENT,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  Referer: BINAMARGA_SOURCE_PAGE_URL,
  Origin: BINAMARGA_ORIGIN,
};

export const BINAMARGA_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": BINAMARGA_USER_AGENT,
  Accept: "application/vnd.apple.mpegurl, application/x-mpegURL, */*",
  Referer: `${BINAMARGA_ORIGIN}/`,
  Origin: BINAMARGA_ORIGIN,
};
