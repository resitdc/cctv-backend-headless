export const DENPASAR_REGION_CODE = "denpasar";
export const DENPASAR_REGION_NAME = "Kota Denpasar";
export const DENPASAR_ORIGIN_URL = "https://atcs.denpasarkota.go.id";
export const DENPASAR_SOURCE_PAGE_URL = `${DENPASAR_ORIGIN_URL}/`;
export const DENPASAR_API_URL = `${DENPASAR_ORIGIN_URL}/api/v3/pv/ldevice`;
export const DENPASAR_STREAM_BASE_URL = `${DENPASAR_ORIGIN_URL}/stream`;

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

// Public frontend client headers embedded in the official ATCS Denpasar portal bundle.
export const DENPASAR_API_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: DENPASAR_SOURCE_PAGE_URL,
  Origin: DENPASAR_ORIGIN_URL,
  "x-client-id": "a194e6ae-d4dd-4b62-a0ac-388922f09303",
  "x-client-secret":
    "f430fde38a031fb657a2a7d6f84644a9aed767a4c22314d4b7c565648acc2396",
};

export const DENPASAR_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "*/*",
  Referer: DENPASAR_SOURCE_PAGE_URL,
  Origin: DENPASAR_ORIGIN_URL,
};
