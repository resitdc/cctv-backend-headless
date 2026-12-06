export const BBWS_CITARUM_REGION_CODE = "bbws-citarum";
export const BBWS_CITARUM_REGION_NAME = "FFWS BBWS Citarum (Bandung & Subang)";
export const BBWS_CITARUM_ORIGIN = "https://ffws-bbwscitarum.id";
export const BBWS_CITARUM_SOURCE_PAGE_URL = `${BBWS_CITARUM_ORIGIN}/page/cctv/cctv`;
export const BBWS_CITARUM_API_URL = "https://api.ffws-bbwscitarum.id/admin/CctvInfo";

export const BBWS_CITARUM_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const BBWS_CITARUM_API_HEADERS: Record<string, string> = {
  "User-Agent": BBWS_CITARUM_USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: BBWS_CITARUM_SOURCE_PAGE_URL,
  Origin: BBWS_CITARUM_ORIGIN,
};
