export const BANDUNG_KAB_REGION_CODE = "bandung-kab";
export const BANDUNG_KAB_REGION_NAME = "Kabupaten Bandung";
export const BANDUNG_KAB_SOURCE_PAGE_URL =
  "https://dishub.bandungkab.go.id/cctv/";
export const BANDUNG_KAB_ORIGIN_URL = "https://dishub.bandungkab.go.id";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const BANDUNG_KAB_PAGE_HEADERS: Record<string, string> = {
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: BANDUNG_KAB_SOURCE_PAGE_URL,
  Origin: BANDUNG_KAB_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};

export const BANDUNG_KAB_STREAM_HEADERS: Record<string, string> = {
  Referer: BANDUNG_KAB_SOURCE_PAGE_URL,
  Origin: BANDUNG_KAB_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};
