export const NGANJUK_REGION_CODE = "nganjuk";
export const NGANJUK_REGION_NAME = "Kabupaten Nganjuk";
export const NGANJUK_ORIGIN_URL = "https://cctv.nganjukkab.go.id";
export const NGANJUK_SOURCE_PAGE_URL = `${NGANJUK_ORIGIN_URL}/`;
export const NGANJUK_API_URL = `${NGANJUK_ORIGIN_URL}/api/get-list`;

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const NGANJUK_API_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: NGANJUK_SOURCE_PAGE_URL,
  Origin: NGANJUK_ORIGIN_URL,
};

export const NGANJUK_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "*/*",
  Referer: NGANJUK_SOURCE_PAGE_URL,
  Origin: NGANJUK_ORIGIN_URL,
};
