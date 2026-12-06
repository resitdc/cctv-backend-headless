export const BBWS_SUM8_REGION_CODE = "bbws-sumatera-8";
export const BBWS_SUM8_REGION_NAME = "BBWS Sumatera VIII (Sumsel & Kepahiang)";
export const BBWS_SUM8_ORIGIN = "https://bbwssumateraviii.co.id";
export const BBWS_SUM8_SOURCE_PAGE_URL = `${BBWS_SUM8_ORIGIN}/cctv`;
export const BBWS_SUM8_API_URL = "https://weatherapi.blitztechnology.tech/test/1";

export const BBWS_SUM8_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const BBWS_SUM8_API_HEADERS: Record<string, string> = {
  "User-Agent": BBWS_SUM8_USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: BBWS_SUM8_SOURCE_PAGE_URL,
  Origin: BBWS_SUM8_ORIGIN,
};

export const BBWS_SUM8_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": BBWS_SUM8_USER_AGENT,
  Accept: "application/vnd.apple.mpegurl, application/x-mpegURL, */*",
  Referer: BBWS_SUM8_SOURCE_PAGE_URL,
  Origin: BBWS_SUM8_ORIGIN,
};
