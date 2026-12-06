export const INDRAMAYU_REGION_CODE = "indramayu";
export const INDRAMAYU_REGION_NAME = "Kabupaten Indramayu";
export const INDRAMAYU_ORIGIN_URL = "https://cctv.indramayukab.go.id";
export const INDRAMAYU_SOURCE_PAGE_URL = `${INDRAMAYU_ORIGIN_URL}/`;
export const INDRAMAYU_HLS_BASE_URL = `${INDRAMAYU_ORIGIN_URL}/hls-stream`;

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const INDRAMAYU_PAGE_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
};

export const INDRAMAYU_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "*/*",
  Referer: INDRAMAYU_SOURCE_PAGE_URL,
  Origin: INDRAMAYU_ORIGIN_URL,
};
