export const KEBUMEN_REGION_CODE = "kebumen";
export const KEBUMEN_REGION_NAME = "Kabupaten Kebumen";
export const KEBUMEN_ORIGIN_URL = "https://cctv.kebumenkab.go.id";
export const KEBUMEN_SOURCE_PAGE_URL = `${KEBUMEN_ORIGIN_URL}/`;
export const KEBUMEN_API_URL = `${KEBUMEN_ORIGIN_URL}/index.php/web/get_cctv`;

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const KEBUMEN_API_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: KEBUMEN_SOURCE_PAGE_URL,
  Origin: KEBUMEN_ORIGIN_URL,
};

export const KEBUMEN_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Referer: KEBUMEN_SOURCE_PAGE_URL,
  Origin: KEBUMEN_ORIGIN_URL,
};
