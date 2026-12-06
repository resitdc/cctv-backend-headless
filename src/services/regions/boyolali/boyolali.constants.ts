export const BOYOLALI_REGION_CODE = "boyolali";
export const BOYOLALI_REGION_NAME = "Kabupaten Boyolali";
export const BOYOLALI_SOURCE_PAGE_URL = "https://pantau.boyolali.go.id/";
export const BOYOLALI_ORIGIN_URL = "https://pantau.boyolali.go.id";
export const BOYOLALI_API_URL =
  "https://pantau.boyolali.go.id/page/device_list";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const BOYOLALI_API_HEADERS: Record<string, string> = {
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: BOYOLALI_SOURCE_PAGE_URL,
  Origin: BOYOLALI_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};

export const BOYOLALI_STREAM_HEADERS: Record<string, string> = {
  Referer: BOYOLALI_SOURCE_PAGE_URL,
  Origin: BOYOLALI_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};
