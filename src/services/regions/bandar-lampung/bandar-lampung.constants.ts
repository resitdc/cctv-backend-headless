export const BANDAR_LAMPUNG_REGION_CODE = "bandar-lampung";
export const BANDAR_LAMPUNG_REGION_NAME = "Kota Bandar Lampung";
export const BANDAR_LAMPUNG_ORIGIN =
  "https://seribuwajah.bandarlampungkota.go.id";
export const BANDAR_LAMPUNG_SOURCE_PAGE_URL = `${BANDAR_LAMPUNG_ORIGIN}/`;
export const BANDAR_LAMPUNG_API_URL =
  "https://api-newseribuwajah.bandarlampungkota.go.id/cctvs";

// Public frontend client key bundled by seribuwajah.bandarlampungkota.go.id
export const BANDAR_LAMPUNG_API_KEY =
  process.env.BANDAR_LAMPUNG_API_KEY?.trim() || "ParkirIlegalDetectKey2026";

export const BANDAR_LAMPUNG_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const BANDAR_LAMPUNG_API_HEADERS: Record<string, string> = {
  "User-Agent": BANDAR_LAMPUNG_USER_AGENT,
  Accept: "application/json, text/plain, */*",
  "x-api-key": BANDAR_LAMPUNG_API_KEY,
  Referer: BANDAR_LAMPUNG_SOURCE_PAGE_URL,
  Origin: BANDAR_LAMPUNG_ORIGIN,
};

export const BANDAR_LAMPUNG_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": BANDAR_LAMPUNG_USER_AGENT,
  Accept: "application/vnd.apple.mpegurl, application/x-mpegURL, */*",
  Referer: BANDAR_LAMPUNG_SOURCE_PAGE_URL,
  Origin: BANDAR_LAMPUNG_ORIGIN,
};
