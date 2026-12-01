export const JAKARTA_REGION_CODE = "jakarta";
export const JAKARTA_REGION_NAME = "DKI Jakarta";
export const JAKARTA_SOURCE_PAGE_URL = "https://jakcctv.jakarta.go.id/";
export const JAKARTA_REFERER_URL = "https://jakcctv.jakarta.go.id/publik";
export const JAKARTA_ORIGIN_URL = "https://jakcctv.jakarta.go.id";
export const JAKARTA_API_URL = "https://jakcctv.jakarta.go.id/publik/data";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const JAKARTA_API_HEADERS: Record<string, string> = {
  Accept: "*/*",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7,la;q=0.6",
  Referer: JAKARTA_REFERER_URL,
  Origin: JAKARTA_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};

export const JAKARTA_STREAM_HEADERS: Record<string, string> = {
  Referer: JAKARTA_SOURCE_PAGE_URL,
  Origin: JAKARTA_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};
