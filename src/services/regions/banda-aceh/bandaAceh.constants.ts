export const BANDA_ACEH_REGION_CODE = "banda-aceh";
export const BANDA_ACEH_REGION_NAME = "Kota Banda Aceh";
export const BANDA_ACEH_ORIGIN = "https://cctv.bandaacehkota.go.id";
export const BANDA_ACEH_SOURCE_PAGE_URL = `${BANDA_ACEH_ORIGIN}/`;
export const BANDA_ACEH_API_URL = `${BANDA_ACEH_ORIGIN}/api/cameras`;

export const BANDA_ACEH_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const BANDA_ACEH_API_HEADERS: Record<string, string> = {
  "User-Agent": BANDA_ACEH_USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: BANDA_ACEH_SOURCE_PAGE_URL,
  Origin: BANDA_ACEH_ORIGIN,
};

export const BANDA_ACEH_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": BANDA_ACEH_USER_AGENT,
  Accept: "application/vnd.apple.mpegurl, application/x-mpegURL, */*",
  Referer: BANDA_ACEH_SOURCE_PAGE_URL,
  Origin: BANDA_ACEH_ORIGIN,
};
