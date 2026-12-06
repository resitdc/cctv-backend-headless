export const PONOROGO_REGION_CODE = "ponorogo";
export const PONOROGO_REGION_NAME = "Kabupaten Ponorogo";
export const PONOROGO_SOURCE_PAGE_URL = "https://gasta.ponorogo.go.id/";
export const PONOROGO_ORIGIN_URL = "https://gasta.ponorogo.go.id";
export const PONOROGO_API_BASE_URL =
  "https://gasta.ponorogo.go.id/api/v1/cctv";

export const PONOROGO_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const PONOROGO_API_HEADERS: Record<string, string> = {
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: PONOROGO_SOURCE_PAGE_URL,
  Origin: PONOROGO_ORIGIN_URL,
  "User-Agent": PONOROGO_USER_AGENT,
};

export const PONOROGO_MSE_CODECS =
  "avc1.640029,avc1.64002A,avc1.640033,avc1.4D0029,avc1.42E01E,hvc1.1.6.L153.B0,hev1.1.6.L153.B0";
