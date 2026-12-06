export const BBWS_C3_REGION_CODE = "bbws-c3";
export const BBWS_C3_REGION_NAME = "BBWS Ciujung Cidanau Cidurian (Banten)";
export const BBWS_C3_ORIGIN = "https://hkabbwsc3.higertech.com";
export const BBWS_C3_SOURCE_PAGE_URL = `${BBWS_C3_ORIGIN}/`;
export const BBWS_C3_MARKERS_API_URL = `${BBWS_C3_ORIGIN}/Home/Markers`;
export const BBWS_C3_STATION_CCTVS_API_URL = (stationId: string): string =>
  `${BBWS_C3_ORIGIN}/Home/cctvs/${encodeURIComponent(stationId)}`;

export const BBWS_C3_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const BBWS_C3_API_HEADERS: Record<string, string> = {
  "User-Agent": BBWS_C3_USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: BBWS_C3_SOURCE_PAGE_URL,
  Origin: BBWS_C3_ORIGIN,
};

export const BBWS_C3_SNAPSHOT_HEADERS: Record<string, string> = {
  "User-Agent": BBWS_C3_USER_AGENT,
  Accept: "image/avif,image/webp,image/apng,image/jpeg,image/*,*/*;q=0.8",
  Referer: BBWS_C3_SOURCE_PAGE_URL,
  Origin: BBWS_C3_ORIGIN,
  "Cache-Control": "no-cache",
};
