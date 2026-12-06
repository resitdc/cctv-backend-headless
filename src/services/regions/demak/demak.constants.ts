export const DEMAK_REGION_CODE = "demak";
export const DEMAK_REGION_NAME = "Kabupaten Demak";
export const DEMAK_ORIGIN_URL = "https://demak.livecctv.id";
export const DEMAK_SOURCE_PAGE_URL = `${DEMAK_ORIGIN_URL}/`;

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const DEMAK_PAGE_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
};

export const DEMAK_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "*/*",
  Referer: DEMAK_SOURCE_PAGE_URL,
  Origin: DEMAK_ORIGIN_URL,
};
