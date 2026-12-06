export const BANYUMAS_REGION_CODE = "banyumas";
export const BANYUMAS_REGION_NAME = "Kabupaten Banyumas";
export const BANYUMAS_ORIGIN_URL = "https://atcs.banyumaskab.go.id";
export const BANYUMAS_SOURCE_PAGE_URL = `${BANYUMAS_ORIGIN_URL}/`;

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const BANYUMAS_PAGE_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
};

export const BANYUMAS_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "*/*",
  Referer: BANYUMAS_SOURCE_PAGE_URL,
  Origin: BANYUMAS_ORIGIN_URL,
};
