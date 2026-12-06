export const BANGKA_BELITUNG_REGION_CODE = "bangka-belitung";
export const BANGKA_BELITUNG_REGION_NAME = "Kepulauan Bangka Belitung (BWS)";
export const BANGKA_BELITUNG_ORIGIN = "https://hkababel.higertech.com";
export const BANGKA_BELITUNG_SOURCE_PAGE_URL = `${BANGKA_BELITUNG_ORIGIN}/`;
export const BANGKA_BELITUNG_CCTVS_API_URL = `${BANGKA_BELITUNG_ORIGIN}/Home/cctvs/all`;
export const BANGKA_BELITUNG_MARKERS_API_URL = `${BANGKA_BELITUNG_ORIGIN}/Home/Markers`;

export const BANGKA_BELITUNG_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const BANGKA_BELITUNG_API_HEADERS: Record<string, string> = {
  "User-Agent": BANGKA_BELITUNG_USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: BANGKA_BELITUNG_SOURCE_PAGE_URL,
  Origin: BANGKA_BELITUNG_ORIGIN,
};

export const BANGKA_BELITUNG_SNAPSHOT_HEADERS: Record<string, string> = {
  "User-Agent": BANGKA_BELITUNG_USER_AGENT,
  Accept: "image/avif,image/webp,image/apng,image/jpeg,image/*,*/*;q=0.8",
  Referer: BANGKA_BELITUNG_SOURCE_PAGE_URL,
  Origin: BANGKA_BELITUNG_ORIGIN,
  "Cache-Control": "no-cache",
};
