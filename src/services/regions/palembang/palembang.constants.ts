export const PALEMBANG_REGION_CODE = "palembang";
export const PALEMBANG_REGION_NAME = "Kota Palembang";
export const PALEMBANG_ORIGIN = "https://cctv.palembang.go.id";
export const PALEMBANG_SOURCE_PAGE_URL = `${PALEMBANG_ORIGIN}/`;
export const PALEMBANG_API_URL = `${PALEMBANG_ORIGIN}/api/cctv?title=`;

export const PALEMBANG_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const PALEMBANG_API_HEADERS: Record<string, string> = {
  "User-Agent": PALEMBANG_USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: PALEMBANG_SOURCE_PAGE_URL,
  Origin: PALEMBANG_ORIGIN,
};

export const PALEMBANG_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": PALEMBANG_USER_AGENT,
  Accept: "application/vnd.apple.mpegurl, application/x-mpegURL, */*",
  Referer: PALEMBANG_SOURCE_PAGE_URL,
  Origin: PALEMBANG_ORIGIN,
};
