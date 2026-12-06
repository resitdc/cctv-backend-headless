export const PEKALONGAN_REGION_CODE = "pekalongan";
export const PEKALONGAN_REGION_NAME = "Kota Pekalongan";
export const PEKALONGAN_SOURCE_PAGE_URL = "https://cctv.pekalongankota.go.id/";
export const PEKALONGAN_ORIGIN_URL = "https://cctv.pekalongankota.go.id";
export const PEKALONGAN_CONFIG_API_URL =
  "https://cctv.pekalongankota.go.id/api/config";
export const PEKALONGAN_STREAM_BASE_URL =
  "https://cctv.pekalongankota.go.id/stream";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const PEKALONGAN_API_HEADERS: Record<string, string> = {
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: PEKALONGAN_SOURCE_PAGE_URL,
  Origin: PEKALONGAN_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};

export const PEKALONGAN_STREAM_HEADERS: Record<string, string> = {
  Referer: PEKALONGAN_SOURCE_PAGE_URL,
  Origin: PEKALONGAN_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};
