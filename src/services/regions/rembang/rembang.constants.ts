export const REMBANG_REGION_CODE = "rembang";
export const REMBANG_REGION_NAME = "Kabupaten Rembang";
export const REMBANG_ORIGIN = "https://cctv.rembangkab.go.id";
export const REMBANG_SOURCE_PAGE_URL = `${REMBANG_ORIGIN}/`;
export const REMBANG_API_URL = "https://smartcity.rembangkab.go.id/api/v1/cctv";

export const REMBANG_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const REMBANG_API_HEADERS: Record<string, string> = {
  "User-Agent": REMBANG_USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: REMBANG_SOURCE_PAGE_URL,
  Origin: REMBANG_ORIGIN,
};

export const REMBANG_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": REMBANG_USER_AGENT,
  Accept: "application/vnd.apple.mpegurl, application/x-mpegURL, */*",
  Referer: REMBANG_SOURCE_PAGE_URL,
  Origin: REMBANG_ORIGIN,
};
