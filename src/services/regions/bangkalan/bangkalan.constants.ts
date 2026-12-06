export const BANGKALAN_REGION_CODE = "bangkalan";
export const BANGKALAN_REGION_NAME = "Kabupaten Bangkalan";
export const BANGKALAN_ORIGIN_URL = "https://cctv.bangkalankab.go.id";
export const BANGKALAN_SOURCE_PAGE_URL = `${BANGKALAN_ORIGIN_URL}/`;
export const BANGKALAN_CATALOG_JS_URL = `${BANGKALAN_ORIGIN_URL}/access.js`;

// Legacy unreachable host excluded from catalog.
export const BANGKALAN_DEAD_STREAM_HOSTS = new Set<string>([
  "res-cctv-bangkalan.inti.net.id",
]);

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const BANGKALAN_PAGE_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "*/*",
  Referer: BANGKALAN_SOURCE_PAGE_URL,
};

export const BANGKALAN_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "*/*",
  Referer: BANGKALAN_SOURCE_PAGE_URL,
  Origin: BANGKALAN_ORIGIN_URL,
};
