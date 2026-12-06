export const PEMATANGSIANTAR_REGION_CODE = "pematangsiantar";
export const PEMATANGSIANTAR_REGION_NAME = "Kota Pematangsiantar";
export const PEMATANGSIANTAR_ORIGIN_URL = "https://cctv.pematangsiantar.go.id";
export const PEMATANGSIANTAR_SOURCE_PAGE_URL = `${PEMATANGSIANTAR_ORIGIN_URL}/`;
export const PEMATANGSIANTAR_STREAM_BASE_URL = "https://stream.rekasadigital.id";

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const PEMATANGSIANTAR_PAGE_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
};

export const PEMATANGSIANTAR_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "*/*",
  Referer: PEMATANGSIANTAR_SOURCE_PAGE_URL,
  Origin: PEMATANGSIANTAR_ORIGIN_URL,
};
