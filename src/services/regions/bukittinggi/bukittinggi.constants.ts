export const BUKITTINGGI_REGION_CODE = "bukittinggi";
export const BUKITTINGGI_REGION_NAME = "Kota Bukittinggi";
export const BUKITTINGGI_ORIGIN = "https://cctv.bukittinggikota.go.id";
export const BUKITTINGGI_SOURCE_PAGE_URL = `${BUKITTINGGI_ORIGIN}/`;
export const BUKITTINGGI_API_URL =
  "https://hls.bukittinggikota.go.id/api/get-list-camera";

export const BUKITTINGGI_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const BUKITTINGGI_API_HEADERS: Record<string, string> = {
  "User-Agent": BUKITTINGGI_USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: BUKITTINGGI_SOURCE_PAGE_URL,
  Origin: BUKITTINGGI_ORIGIN,
};

export const BUKITTINGGI_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": BUKITTINGGI_USER_AGENT,
  Accept: "application/vnd.apple.mpegurl, application/x-mpegURL, */*",
  Referer: BUKITTINGGI_SOURCE_PAGE_URL,
  Origin: BUKITTINGGI_ORIGIN,
};
