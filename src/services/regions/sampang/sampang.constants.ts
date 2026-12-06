export const SAMPANG_REGION_CODE = "sampang";
export const SAMPANG_REGION_NAME = "Kabupaten Sampang";
export const SAMPANG_ORIGIN_URL = "https://sampangkab.go.id";
export const SAMPANG_SOURCE_PAGE_URL = `${SAMPANG_ORIGIN_URL}/cctv`;

export const SAMPANG_CATEGORIES = [
  "Lantas",
  "Area Publik",
  "Kantor",
  "Layanan Publik",
] as const;

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const SAMPANG_PAGE_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  Referer: SAMPANG_SOURCE_PAGE_URL,
};

export const SAMPANG_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "*/*",
  Referer: SAMPANG_SOURCE_PAGE_URL,
  Origin: SAMPANG_ORIGIN_URL,
};
