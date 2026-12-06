export const JEPARA_REGION_CODE = "jepara";
export const JEPARA_REGION_NAME = "Kabupaten Jepara";
export const JEPARA_SOURCE_PAGE_URL = "https://samudra.jepara.go.id/cctv";
export const JEPARA_ORIGIN_URL = "https://samudra.jepara.go.id";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const JEPARA_PAGE_HEADERS: Record<string, string> = {
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: JEPARA_SOURCE_PAGE_URL,
  Origin: JEPARA_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};

export const JEPARA_STREAM_HEADERS: Record<string, string> = {
  Referer: JEPARA_SOURCE_PAGE_URL,
  Origin: JEPARA_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};
