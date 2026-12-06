export const KLATEN_REGION_CODE = "klaten";
export const KLATEN_REGION_NAME = "Kabupaten Klaten";
export const KLATEN_SOURCE_PAGE_URL = "https://cctv.klaten.go.id/";
export const KLATEN_ORIGIN_URL = "https://cctv.klaten.go.id";
export const KLATEN_API_URL =
  "https://cctv-api.rpd.my.id/api/cameras/home";
export const KLATEN_DOMAIN_ID = "5";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const KLATEN_API_HEADERS: Record<string, string> = {
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: KLATEN_SOURCE_PAGE_URL,
  Origin: KLATEN_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};

export const KLATEN_STREAM_HEADERS: Record<string, string> = {
  Referer: KLATEN_SOURCE_PAGE_URL,
  Origin: KLATEN_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};
