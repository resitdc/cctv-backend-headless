export const BPJT_TOL_REGION_CODE = "bpjt-tol";
export const BPJT_TOL_REGION_NAME = "BPJT Jalan Tol Nasional";
export const BPJT_TOL_ORIGIN = "https://bpjt.pu.go.id";
export const BPJT_TOL_SOURCE_PAGE_URL = `${BPJT_TOL_ORIGIN}/cctv/`;

export const BPJT_TOL_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const BPJT_TOL_PAGE_HEADERS: Record<string, string> = {
  "User-Agent": BPJT_TOL_USER_AGENT,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  Referer: BPJT_TOL_SOURCE_PAGE_URL,
  Origin: BPJT_TOL_ORIGIN,
};

export const BPJT_TOL_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": BPJT_TOL_USER_AGENT,
  Accept: "application/vnd.apple.mpegurl, application/x-mpegURL, */*",
  Referer: BPJT_TOL_SOURCE_PAGE_URL,
  Origin: BPJT_TOL_ORIGIN,
};
