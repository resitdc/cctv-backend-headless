export const MOJOKERTO_KAB_REGION_CODE = "mojokerto-kab";
export const MOJOKERTO_KAB_REGION_NAME = "Kabupaten Mojokerto";
export const MOJOKERTO_KAB_SOURCE_PAGE_URL =
  "https://dishubcctv.mojokertokab.go.id/";
export const MOJOKERTO_KAB_ORIGIN_URL = "https://dishubcctv.mojokertokab.go.id";
export const MOJOKERTO_KAB_API_URL =
  "https://dishubcctv.mojokertokab.go.id/api/master/perangkat/all-cctv";
export const MOJOKERTO_KAB_WS_BASE_URL =
  "wss://dishubstreaming.mojokertokab.go.id/rtsp";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const MOJOKERTO_KAB_API_HEADERS: Record<string, string> = {
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: MOJOKERTO_KAB_SOURCE_PAGE_URL,
  Origin: MOJOKERTO_KAB_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};
