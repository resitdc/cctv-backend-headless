export const TEMANGGUNG_REGION_CODE = "temanggung";
export const TEMANGGUNG_REGION_NAME = "Kabupaten Temanggung";
export const TEMANGGUNG_ORIGIN = "https://cctv.temanggungkab.go.id";
export const TEMANGGUNG_SOURCE_PAGE_URL = `${TEMANGGUNG_ORIGIN}/`;
export const TEMANGGUNG_API_URL = `${TEMANGGUNG_ORIGIN}/api/public/map`;
export const TEMANGGUNG_STREAM_BASE_URL = `${TEMANGGUNG_ORIGIN}/stream/hls`;

export const TEMANGGUNG_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const TEMANGGUNG_API_HEADERS: Record<string, string> = {
  "User-Agent": TEMANGGUNG_USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: TEMANGGUNG_SOURCE_PAGE_URL,
  Origin: TEMANGGUNG_ORIGIN,
};

export const TEMANGGUNG_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": TEMANGGUNG_USER_AGENT,
  Accept: "application/vnd.apple.mpegurl, application/x-mpegURL, */*",
  Referer: TEMANGGUNG_SOURCE_PAGE_URL,
  Origin: TEMANGGUNG_ORIGIN,
};
