export const TULUNGAGUNG_REGION_CODE = "tulungagung";
export const TULUNGAGUNG_REGION_NAME = "Kabupaten Tulungagung";
export const TULUNGAGUNG_ORIGIN = "https://cctvdishub.tulungagung.go.id";
export const TULUNGAGUNG_SOURCE_PAGE_URL = `${TULUNGAGUNG_ORIGIN}/`;
export const TULUNGAGUNG_SITEMAP_URL = `${TULUNGAGUNG_ORIGIN}/sitemap.xml`;

export const TULUNGAGUNG_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const TULUNGAGUNG_PAGE_HEADERS: Record<string, string> = {
  Accept: "application/xml, text/xml, */*;q=0.8",
  Referer: TULUNGAGUNG_SOURCE_PAGE_URL,
};

export const TULUNGAGUNG_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": TULUNGAGUNG_USER_AGENT,
  Accept: "application/vnd.apple.mpegurl, application/x-mpegURL, */*",
  Referer: TULUNGAGUNG_SOURCE_PAGE_URL,
  Origin: TULUNGAGUNG_ORIGIN,
};
