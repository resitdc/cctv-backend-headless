export const SEMARANG_REGION_CODE = "semarang";
export const SEMARANG_REGION_NAME = "Kota Semarang";
export const SEMARANG_SOURCE_PAGE_URL = "https://pantausemar.semarangkota.go.id/";
export const SEMARANG_ORIGIN_URL = "https://pantausemar.semarangkota.go.id";

export const SEMARANG_DEFAULT_CATEGORY_IDS: string[] = [
  "fc3ed271-787c-4191-a7dd-fc84314a9f71", // PANTAU LALIN
  "ee2827a7-f7a2-4599-bd22-5bbf4844fa2d", // KANTOR PEMERINTAHAN
  "5b5b7e51-3a2e-446f-8fae-50d8e9e7196d", // PANTAU POMPA AIR
  "815111a4-2beb-41f0-a44a-d6d11dfc31ca", // PARIWISATA
  "df69dbea-87c9-4d79-9ddc-f388c33f2dc9", // RAWAN GENANGAN AIR
  "194fd5d9-098f-4dbe-93da-8288c6761bf0", // SUNGAI
  "78076941-792e-4bd1-93cb-e1cd415cf15c", // RT RW
];

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const SEMARANG_PAGE_HEADERS: Record<string, string> = {
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7",
  Referer: SEMARANG_SOURCE_PAGE_URL,
  Origin: SEMARANG_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};

export const SEMARANG_STREAM_HEADERS: Record<string, string> = {
  Referer: SEMARANG_SOURCE_PAGE_URL,
  Origin: SEMARANG_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};
