export const PESISIR_SELATAN_REGION_CODE = "pesisir-selatan";
export const PESISIR_SELATAN_REGION_NAME = "Kabupaten Pesisir Selatan";
export const PESISIR_SELATAN_ORIGIN = "https://cctv.pesisirselatankab.go.id";
export const PESISIR_SELATAN_SOURCE_PAGE_URL = `${PESISIR_SELATAN_ORIGIN}/`;
export const PESISIR_SELATAN_API_URL = `${PESISIR_SELATAN_ORIGIN}/api.php?action=get_cameras`;

export const PESISIR_SELATAN_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const PESISIR_SELATAN_API_HEADERS: Record<string, string> = {
  "User-Agent": PESISIR_SELATAN_USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: PESISIR_SELATAN_SOURCE_PAGE_URL,
  Origin: PESISIR_SELATAN_ORIGIN,
};

export const PESISIR_SELATAN_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": PESISIR_SELATAN_USER_AGENT,
  Accept: "application/vnd.apple.mpegurl, application/x-mpegURL, */*",
  Referer: PESISIR_SELATAN_SOURCE_PAGE_URL,
  Origin: PESISIR_SELATAN_ORIGIN,
};
