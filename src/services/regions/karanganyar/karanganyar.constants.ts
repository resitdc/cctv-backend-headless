export const KARANGANYAR_REGION_CODE = "karanganyar";
export const KARANGANYAR_REGION_NAME = "Kabupaten Karanganyar";
export const KARANGANYAR_ORIGIN_URL = "https://cctv.karanganyarkab.go.id";
export const KARANGANYAR_SOURCE_PAGE_URL = `${KARANGANYAR_ORIGIN_URL}/`;
export const KARANGANYAR_API_URL = `${KARANGANYAR_ORIGIN_URL}/api/cctv`;

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const KARANGANYAR_PAGE_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
};

export const KARANGANYAR_API_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: KARANGANYAR_SOURCE_PAGE_URL,
  Origin: KARANGANYAR_ORIGIN_URL,
  "x-client-app": "podanglawu-cctv-portal",
};

export const KARANGANYAR_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "*/*",
  Referer: KARANGANYAR_SOURCE_PAGE_URL,
  Origin: KARANGANYAR_ORIGIN_URL,
};
