export const BWS_SUM5_REGION_CODE = "bws-sumatera-5";
export const BWS_SUM5_REGION_NAME = "BWS Sumatera V (Sumatera Barat)";
export const BWS_SUM5_ORIGIN = "https://hkasumatera5.higertech.com";
export const BWS_SUM5_SOURCE_PAGE_URL = `${BWS_SUM5_ORIGIN}/`;
export const BWS_SUM5_CCTVS_API_URL = `${BWS_SUM5_ORIGIN}/Home/cctvs/all`;
export const BWS_SUM5_MARKERS_API_URL = `${BWS_SUM5_ORIGIN}/Home/Markers`;

export const BWS_SUM5_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const BWS_SUM5_API_HEADERS: Record<string, string> = {
  "User-Agent": BWS_SUM5_USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: BWS_SUM5_SOURCE_PAGE_URL,
  Origin: BWS_SUM5_ORIGIN,
};

export const BWS_SUM5_SNAPSHOT_HEADERS: Record<string, string> = {
  "User-Agent": BWS_SUM5_USER_AGENT,
  Accept: "image/avif,image/webp,image/apng,image/jpeg,image/*,*/*;q=0.8",
  Referer: BWS_SUM5_SOURCE_PAGE_URL,
  Origin: BWS_SUM5_ORIGIN,
  "Cache-Control": "no-cache",
};
