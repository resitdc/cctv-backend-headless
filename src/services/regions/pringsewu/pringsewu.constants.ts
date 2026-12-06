export const PRINGSEWU_REGION_CODE = "pringsewu";
export const PRINGSEWU_REGION_NAME = "Kabupaten Pringsewu";
export const PRINGSEWU_ORIGIN = "https://cctv.pringsewukab.go.id";
export const PRINGSEWU_SOURCE_PAGE_URL = `${PRINGSEWU_ORIGIN}/cctvfullscreen`;
export const PRINGSEWU_STREAM_ORIGIN = "https://stream.pringsewukab.go.id";

export const PRINGSEWU_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const PRINGSEWU_PAGE_HEADERS: Record<string, string> = {
  "User-Agent": PRINGSEWU_USER_AGENT,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  Referer: `${PRINGSEWU_ORIGIN}/`,
  Origin: PRINGSEWU_ORIGIN,
};

export const PRINGSEWU_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": PRINGSEWU_USER_AGENT,
  Accept: "application/vnd.apple.mpegurl, application/x-mpegURL, */*",
  Referer: `${PRINGSEWU_ORIGIN}/`,
  Origin: PRINGSEWU_ORIGIN,
};
