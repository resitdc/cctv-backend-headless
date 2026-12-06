export const SITUBONDO_REGION_CODE = "situbondo";
export const SITUBONDO_REGION_NAME = "Kabupaten Situbondo";
export const SITUBONDO_SOURCE_PAGE_URL = "https://cctv.situbondokab.go.id/";
export const SITUBONDO_ORIGIN_URL = "https://cctv.situbondokab.go.id";
export const SITUBONDO_STREAM_API_BASE =
  "https://cctv.situbondokab.go.id/stream";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const SITUBONDO_PAGE_HEADERS: Record<string, string> = {
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: SITUBONDO_SOURCE_PAGE_URL,
  Origin: SITUBONDO_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};

export const SITUBONDO_API_HEADERS: Record<string, string> = {
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: SITUBONDO_SOURCE_PAGE_URL,
  Origin: SITUBONDO_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};

export const SITUBONDO_STREAM_HEADERS: Record<string, string> = {
  Referer: SITUBONDO_SOURCE_PAGE_URL,
  Origin: SITUBONDO_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};
