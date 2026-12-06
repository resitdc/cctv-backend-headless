export const BANTUL_REGION_CODE = "bantul";
export const BANTUL_REGION_NAME = "Kabupaten Bantul";
export const BANTUL_ORIGIN_URL = "https://bantulpedia.bantulkab.go.id";
export const BANTUL_SOURCE_PAGE_URL = `${BANTUL_ORIGIN_URL}/cctv`;
export const BANTUL_API_URL = `${BANTUL_ORIGIN_URL}/api/bss/cctv/0/500`;
export const BANTUL_STREAM_BASE_URL = "https://stream.bantulkab.go.id/memfs";

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const BANTUL_API_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: BANTUL_SOURCE_PAGE_URL,
  Origin: BANTUL_ORIGIN_URL,
};

export const BANTUL_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "*/*",
  Referer: BANTUL_SOURCE_PAGE_URL,
  Origin: BANTUL_ORIGIN_URL,
};
