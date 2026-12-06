export const CIREBON_REGION_CODE = "cirebon";
export const CIREBON_REGION_NAME = "Kota Cirebon";
export const CIREBON_SOURCE_PAGE_URL = "https://cctv.cirebonkota.go.id/";
export const CIREBON_ORIGIN_URL = "https://cctv.cirebonkota.go.id";
export const CIREBON_API_URL = "https://cctv.cirebonkota.go.id/api/status";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const CIREBON_API_HEADERS: Record<string, string> = {
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: CIREBON_SOURCE_PAGE_URL,
  Origin: CIREBON_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};

export const CIREBON_STREAM_HEADERS: Record<string, string> = {
  Referer: CIREBON_SOURCE_PAGE_URL,
  Origin: CIREBON_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};
