export const MADIUN_REGION_CODE = "madiun";
export const MADIUN_REGION_NAME = "Kota Madiun";
export const MADIUN_ORIGIN = "http://103.149.120.205";
export const MADIUN_SOURCE_PAGE_URL = `${MADIUN_ORIGIN}/cctv/`;
export const MADIUN_LOCATIONS_API_URL = `${MADIUN_ORIGIN}/api/app/location`;
export const MADIUN_WS_BASE_URL =
  "wss://cctv.villabs.id/streamer-jsmpeg/streamer";

export const MADIUN_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const MADIUN_API_HEADERS: Record<string, string> = {
  "User-Agent": MADIUN_USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: MADIUN_SOURCE_PAGE_URL,
  Origin: MADIUN_ORIGIN,
};
