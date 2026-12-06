export const PURWOREJO_REGION_CODE = "purworejo";
export const PURWOREJO_REGION_NAME = "Kabupaten Purworejo";
export const PURWOREJO_ORIGIN_URL = "https://lekjo.purworejokab.go.id";
export const PURWOREJO_SOURCE_PAGE_URL = `${PURWOREJO_ORIGIN_URL}/`;
export const PURWOREJO_VIDEOS_API_URL = `${PURWOREJO_ORIGIN_URL}/api/public/videos`;
export const PURWOREJO_LOCATIONS_API_URL = `${PURWOREJO_ORIGIN_URL}/api/public/locations`;
export const PURWOREJO_STREAM_BASE_URL =
  "https://lemasjo.purworejokab.go.id:8181/memfs";

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const PURWOREJO_API_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: PURWOREJO_SOURCE_PAGE_URL,
  Origin: PURWOREJO_ORIGIN_URL,
};

export const PURWOREJO_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "*/*",
  Referer: PURWOREJO_SOURCE_PAGE_URL,
  Origin: PURWOREJO_ORIGIN_URL,
};
