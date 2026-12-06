export const MAGELANG_REGION_CODE = "magelang";
export const MAGELANG_REGION_NAME = "Kota Magelang";
export const MAGELANG_ORIGIN_URL = "https://cctv.magelangkota.go.id";
export const MAGELANG_SOURCE_PAGE_URL = `${MAGELANG_ORIGIN_URL}/map`;

// Host confirmed unreachable/timing out on upstream; exclude from catalog.
export const MAGELANG_DEAD_STREAM_HOSTS = new Set<string>([
  "stream.cctv.magelangkota.go.id",
]);

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const MAGELANG_PAGE_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
};

export const MAGELANG_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "*/*",
  Referer: `${MAGELANG_ORIGIN_URL}/`,
  Origin: MAGELANG_ORIGIN_URL,
};
