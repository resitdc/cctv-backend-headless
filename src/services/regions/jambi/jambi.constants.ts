export const JAMBI_REGION_CODE = "jambi";
export const JAMBI_REGION_NAME = "Kota Jambi";
export const JAMBI_ORIGIN = "https://cctv.jambikota.go.id";
export const JAMBI_SOURCE_PAGE_URL = `${JAMBI_ORIGIN}/`;
export const JAMBI_STREAMS_SCRIPT_URL = `${JAMBI_ORIGIN}/js/streams.data.obs.js`;

export const JAMBI_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const JAMBI_PAGE_HEADERS: Record<string, string> = {
  "User-Agent": JAMBI_USER_AGENT,
  Accept: "application/javascript, text/javascript, */*;q=0.8",
  Referer: JAMBI_SOURCE_PAGE_URL,
  Origin: JAMBI_ORIGIN,
};

export const JAMBI_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": JAMBI_USER_AGENT,
  Accept: "application/vnd.apple.mpegurl, application/x-mpegURL, */*",
  Referer: JAMBI_SOURCE_PAGE_URL,
  Origin: JAMBI_ORIGIN,
};
