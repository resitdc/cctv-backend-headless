export const MALANG_REGION_CODE = "malang";
export const MALANG_REGION_NAME = "Kota Malang";
export const MALANG_BOOTSTRAP_URL = "https://cctv.malangkota.go.id/";
export const MALANG_SOURCE_PAGE_URL = "https://cctv.malangkota.go.id/sebaran-cctv";
export const MALANG_ORIGIN_URL = "https://cctv.malangkota.go.id";
export const MALANG_API_URL = "https://cctv.malangkota.go.id/api/v2/get-cameras";
export const MALANG_STREAM_BASE_URL =
  "https://cctv.malangkota.go.id/cctv-stream/streams";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const MALANG_PAGE_HEADERS: Record<string, string> = {
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  "User-Agent": DEFAULT_USER_AGENT,
};

export const MALANG_API_HEADERS: Record<string, string> = {
  Accept: "application/json, text/javascript, */*; q=0.01",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: MALANG_SOURCE_PAGE_URL,
  Origin: MALANG_ORIGIN_URL,
  "X-Requested-With": "XMLHttpRequest",
  "User-Agent": DEFAULT_USER_AGENT,
};

export const MALANG_STREAM_HEADERS: Record<string, string> = {
  Referer: MALANG_SOURCE_PAGE_URL,
  Origin: MALANG_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};
