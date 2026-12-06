export const PADANG_PANJANG_REGION_CODE = "padang-panjang";
export const PADANG_PANJANG_REGION_NAME = "Kota Padang Panjang";
export const PADANG_PANJANG_ORIGIN = "https://cctv.padangpanjang.go.id";
export const PADANG_PANJANG_SOURCE_PAGE_URL = `${PADANG_PANJANG_ORIGIN}/`;
export const PADANG_PANJANG_API_URL = `${PADANG_PANJANG_ORIGIN}/getCctv`;

export const PADANG_PANJANG_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const PADANG_PANJANG_API_HEADERS: Record<string, string> = {
  "User-Agent": PADANG_PANJANG_USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: PADANG_PANJANG_SOURCE_PAGE_URL,
  Origin: PADANG_PANJANG_ORIGIN,
};

export const PADANG_PANJANG_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": PADANG_PANJANG_USER_AGENT,
  Accept: "application/vnd.apple.mpegurl, application/x-mpegURL, */*",
  Referer: PADANG_PANJANG_SOURCE_PAGE_URL,
  Origin: PADANG_PANJANG_ORIGIN,
};
