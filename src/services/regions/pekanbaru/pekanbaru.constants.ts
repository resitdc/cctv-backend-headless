export const PEKANBARU_REGION_CODE = "pekanbaru";
export const PEKANBARU_REGION_NAME = "Kota Pekanbaru";
export const PEKANBARU_ORIGIN = "https://cctv-map.pekanbaru.go.id";
export const PEKANBARU_SOURCE_PAGE_URL = `${PEKANBARU_ORIGIN}/cctv`;

export const PEKANBARU_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const PEKANBARU_PAGE_HEADERS: Record<string, string> = {
  "User-Agent": PEKANBARU_USER_AGENT,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  Referer: `${PEKANBARU_ORIGIN}/`,
  Origin: PEKANBARU_ORIGIN,
};

export const PEKANBARU_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": PEKANBARU_USER_AGENT,
  Accept: "application/vnd.apple.mpegurl, application/x-mpegURL, */*",
  Referer: PEKANBARU_SOURCE_PAGE_URL,
  Origin: PEKANBARU_ORIGIN,
};
