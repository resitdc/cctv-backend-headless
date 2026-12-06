export const YOGYAKARTA_REGION_CODE = "yogyakarta";
export const YOGYAKARTA_REGION_NAME = "Kota Yogyakarta";
export const YOGYAKARTA_ORIGIN_URL = "https://cctv.jogjakota.go.id";
export const YOGYAKARTA_SOURCE_PAGE_URL = `${YOGYAKARTA_ORIGIN_URL}/`;
export const YOGYAKARTA_API_URL = `${YOGYAKARTA_ORIGIN_URL}/home/getdata`;

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const YOGYAKARTA_API_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "application/json, text/javascript, */*; q=0.01",
  "X-Requested-With": "XMLHttpRequest",
  Referer: YOGYAKARTA_SOURCE_PAGE_URL,
  Origin: YOGYAKARTA_ORIGIN_URL,
};

export const YOGYAKARTA_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "*/*",
  Referer: YOGYAKARTA_SOURCE_PAGE_URL,
  Origin: YOGYAKARTA_ORIGIN_URL,
};
