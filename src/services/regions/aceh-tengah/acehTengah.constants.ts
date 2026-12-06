import https from "https";

export const ACEH_TENGAH_REGION_CODE = "aceh-tengah";
export const ACEH_TENGAH_REGION_NAME = "Kabupaten Aceh Tengah";
export const ACEH_TENGAH_ORIGIN = "https://pematang.acehtengahkab.go.id";
export const ACEH_TENGAH_SOURCE_PAGE_URL = `${ACEH_TENGAH_ORIGIN}/`;
export const ACEH_TENGAH_STREAM_BASE_URL = `${ACEH_TENGAH_ORIGIN}/stream/api/stream.m3u8`;
export const ACEH_TENGAH_FRAME_BASE_URL = `${ACEH_TENGAH_ORIGIN}/stream/api/frame.jpeg`;

export const ACEH_TENGAH_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const ACEH_TENGAH_PAGE_HEADERS: Record<string, string> = {
  "User-Agent": ACEH_TENGAH_USER_AGENT,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  Referer: ACEH_TENGAH_SOURCE_PAGE_URL,
  Origin: ACEH_TENGAH_ORIGIN,
};

export const ACEH_TENGAH_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": ACEH_TENGAH_USER_AGENT,
  Accept: "application/vnd.apple.mpegurl, application/x-mpegURL, */*",
  Referer: ACEH_TENGAH_SOURCE_PAGE_URL,
  Origin: ACEH_TENGAH_ORIGIN,
};

// Upstream omits an intermediate TLS CA certificate in its chain.
export const ACEH_TENGAH_HTTPS_AGENT = new https.Agent({
  keepAlive: true,
  rejectUnauthorized: false,
});
