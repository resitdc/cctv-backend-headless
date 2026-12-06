export const PEKALONGAN_KAB_REGION_CODE = "pekalongan-kab";
export const PEKALONGAN_KAB_REGION_NAME = "Kabupaten Pekalongan";
export const PEKALONGAN_KAB_ORIGIN_URL = "https://cctv.pekalongankab.go.id";
export const PEKALONGAN_KAB_SOURCE_PAGE_URL = `${PEKALONGAN_KAB_ORIGIN_URL}/cctv`;
export const PEKALONGAN_KAB_API_URL = `${PEKALONGAN_KAB_ORIGIN_URL}/cctv-json`;

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const PEKALONGAN_KAB_API_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: PEKALONGAN_KAB_SOURCE_PAGE_URL,
  Origin: PEKALONGAN_KAB_ORIGIN_URL,
};

export const PEKALONGAN_KAB_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "*/*",
  Referer: PEKALONGAN_KAB_SOURCE_PAGE_URL,
  Origin: PEKALONGAN_KAB_ORIGIN_URL,
};
