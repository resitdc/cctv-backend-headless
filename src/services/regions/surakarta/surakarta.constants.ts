export const SURAKARTA_REGION_CODE = "surakarta";
export const SURAKARTA_REGION_NAME = "Kota Surakarta";
export const SURAKARTA_SOURCE_PAGE_URL =
  "https://ccroom-dishub.surakarta.go.id/cctv";
export const SURAKARTA_ORIGIN_URL = "https://ccroom-dishub.surakarta.go.id";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const SURAKARTA_PAGE_HEADERS: Record<string, string> = {
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: SURAKARTA_SOURCE_PAGE_URL,
  Origin: SURAKARTA_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};

export const SURAKARTA_STREAM_HEADERS: Record<string, string> = {
  Referer: SURAKARTA_SOURCE_PAGE_URL,
  Origin: SURAKARTA_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};
