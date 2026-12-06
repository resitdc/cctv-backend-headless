export const KEDIRI_REGION_CODE = "kediri";
export const KEDIRI_REGION_NAME = "Kota Kediri";
export const KEDIRI_SOURCE_PAGE_URL =
  "https://dishub.kedirikota.go.id/live-streaming-atcs/";
export const KEDIRI_ORIGIN_URL = "https://dishub.kedirikota.go.id";
export const KEDIRI_STREAM_BASE_URL = "https://pplterpadu.kedirikota.go.id:8888";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const KEDIRI_PAGE_HEADERS: Record<string, string> = {
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: KEDIRI_SOURCE_PAGE_URL,
  Origin: KEDIRI_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};

export const KEDIRI_STREAM_HEADERS: Record<string, string> = {
  Referer: KEDIRI_SOURCE_PAGE_URL,
  Origin: KEDIRI_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};
