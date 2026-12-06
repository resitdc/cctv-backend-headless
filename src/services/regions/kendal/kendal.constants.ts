export const KENDAL_REGION_CODE = "kendal";
export const KENDAL_REGION_NAME = "Kabupaten Kendal";
export const KENDAL_ORIGIN_URL = "https://cctv.kendalkab.go.id";
export const KENDAL_SOURCE_PAGE_URL = `${KENDAL_ORIGIN_URL}/`;
export const KENDAL_HEALTH_API_URL = `${KENDAL_ORIGIN_URL}/api/health`;

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const KENDAL_API_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: KENDAL_SOURCE_PAGE_URL,
  Origin: KENDAL_ORIGIN_URL,
};

export const KENDAL_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
  Referer: KENDAL_SOURCE_PAGE_URL,
  Origin: KENDAL_ORIGIN_URL,
};
