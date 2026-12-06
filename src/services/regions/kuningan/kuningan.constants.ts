export const KUNINGAN_REGION_CODE = "kuningan";
export const KUNINGAN_REGION_NAME = "Kabupaten Kuningan";
export const KUNINGAN_SOURCE_PAGE_URL = "https://cctv.kuningankab.go.id/";
export const KUNINGAN_ORIGIN_URL = "https://cctv.kuningankab.go.id";
export const KUNINGAN_STREAM_BASE_URL = "https://cctv.kuningankab.go.id/stream";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const KUNINGAN_PAGE_HEADERS: Record<string, string> = {
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: KUNINGAN_SOURCE_PAGE_URL,
  Origin: KUNINGAN_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};

export const KUNINGAN_STREAM_HEADERS: Record<string, string> = {
  Referer: KUNINGAN_SOURCE_PAGE_URL,
  Origin: KUNINGAN_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};
