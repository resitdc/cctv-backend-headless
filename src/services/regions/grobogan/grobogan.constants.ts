export const GROBOGAN_REGION_CODE = "grobogan";
export const GROBOGAN_REGION_NAME = "Kabupaten Grobogan";
export const GROBOGAN_ORIGIN_URL = "https://cctv.dishub.grobogan.go.id";
export const GROBOGAN_SOURCE_PAGE_URL = `${GROBOGAN_ORIGIN_URL}/`;
export const GROBOGAN_CONFIG_URL = `${GROBOGAN_ORIGIN_URL}/config.json`;
export const GROBOGAN_API_URL = `${GROBOGAN_ORIGIN_URL}/apiv2.php?request=cameras`;
export const GROBOGAN_DEFAULT_API_KEY = "cris";

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const GROBOGAN_BASE_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: GROBOGAN_SOURCE_PAGE_URL,
  Origin: GROBOGAN_ORIGIN_URL,
};

export const GROBOGAN_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "*/*",
  Referer: GROBOGAN_SOURCE_PAGE_URL,
  Origin: GROBOGAN_ORIGIN_URL,
};
