export const BANTEN_REGION_CODE = "banten";
export const BANTEN_REGION_NAME = "Provinsi Banten";
export const BANTEN_ORIGIN = "https://cctv.bantenprov.go.id";
export const BANTEN_SOURCE_PAGE_URL = `${BANTEN_ORIGIN}/`;
export const BANTEN_API_URL = `${BANTEN_ORIGIN}/service/cctv-lists`;
export const BANTEN_STREAM_BASE_URL = `${BANTEN_ORIGIN}/service/stream-cctv`;

export const BANTEN_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const BANTEN_API_HEADERS: Record<string, string> = {
  "User-Agent": BANTEN_USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: BANTEN_SOURCE_PAGE_URL,
  Origin: BANTEN_ORIGIN,
};

export const BANTEN_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": BANTEN_USER_AGENT,
  Accept: "application/vnd.apple.mpegurl, application/x-mpegURL, */*",
  Referer: BANTEN_SOURCE_PAGE_URL,
  Origin: BANTEN_ORIGIN,
};
