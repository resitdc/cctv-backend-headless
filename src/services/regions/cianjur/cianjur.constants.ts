export const CIANJUR_REGION_CODE = "cianjur";
export const CIANJUR_REGION_NAME = "Kabupaten Cianjur";
export const CIANJUR_SOURCE_PAGE_URL = "https://atcs.cianjurkab.go.id/";
export const CIANJUR_ORIGIN_URL = "https://atcs.cianjurkab.go.id";
export const CIANJUR_API_URL = "https://atcs.cianjurkab.go.id/get-maps";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const CIANJUR_API_HEADERS: Record<string, string> = {
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: CIANJUR_SOURCE_PAGE_URL,
  Origin: CIANJUR_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};

export const CIANJUR_STREAM_HEADERS: Record<string, string> = {
  Referer: CIANJUR_SOURCE_PAGE_URL,
  Origin: CIANJUR_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};
