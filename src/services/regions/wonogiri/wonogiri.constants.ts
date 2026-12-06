export const WONOGIRI_REGION_CODE = "wonogiri";
export const WONOGIRI_REGION_NAME = "Kabupaten Wonogiri";
export const WONOGIRI_ORIGIN_URL = "https://smartcity.wonogirikab.go.id";
export const WONOGIRI_SOURCE_PAGE_URL = `${WONOGIRI_ORIGIN_URL}/smart-governance/cctv/22`;

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const WONOGIRI_PAGE_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
};

export const WONOGIRI_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "*/*",
  Referer: `${WONOGIRI_ORIGIN_URL}/`,
  Origin: WONOGIRI_ORIGIN_URL,
};
