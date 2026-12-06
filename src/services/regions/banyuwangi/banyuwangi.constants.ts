export const BANYUWANGI_REGION_CODE = "banyuwangi";
export const BANYUWANGI_REGION_NAME = "Kabupaten Banyuwangi";
export const BANYUWANGI_ORIGIN = "https://live.banyuwangikab.go.id";
export const BANYUWANGI_SOURCE_PAGE_URL = `${BANYUWANGI_ORIGIN}/`;
export const BANYUWANGI_API_URL = `${BANYUWANGI_ORIGIN}/api/v1/cameras?public=true`;
export const BANYUWANGI_PLAYBACK_SESSION_URL = (cameraId: string): string =>
  `${BANYUWANGI_ORIGIN}/api/v1/cameras/${encodeURIComponent(cameraId)}/playback-session`;

export const BANYUWANGI_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const BANYUWANGI_API_HEADERS: Record<string, string> = {
  "User-Agent": BANYUWANGI_USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: BANYUWANGI_SOURCE_PAGE_URL,
  Origin: BANYUWANGI_ORIGIN,
};

export const BANYUWANGI_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": BANYUWANGI_USER_AGENT,
  Accept: "application/vnd.apple.mpegurl, application/x-mpegURL, */*",
  Referer: BANYUWANGI_SOURCE_PAGE_URL,
  Origin: BANYUWANGI_ORIGIN,
};
