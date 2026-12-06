export const BONDOWOSO_REGION_CODE = "bondowoso";
export const BONDOWOSO_REGION_NAME = "Kabupaten Bondowoso";
export const BONDOWOSO_ORIGIN_URL = "https://berkah.bondowosokab.go.id";
export const BONDOWOSO_SOURCE_PAGE_URL = `${BONDOWOSO_ORIGIN_URL}/cctvpage`;
export const BONDOWOSO_API_URL = `${BONDOWOSO_ORIGIN_URL}:5500/api/android/init/layanan-publik-new`;
export const BONDOWOSO_ZM_STREAM_BASE =
  "https://cctv.bondowosokab.go.id/cgi-bin/nph-zms";

// Public read-only viewer parameters embedded in the official Bondowoso Berkah frontend bundle.
export const BONDOWOSO_ZM_VIEWER_USER = "view";
export const BONDOWOSO_ZM_VIEWER_PASS = "K0minfo";

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const BONDOWOSO_API_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "application/json, text/plain, */*",
  Referer: BONDOWOSO_SOURCE_PAGE_URL,
  Origin: BONDOWOSO_ORIGIN_URL,
  "bondowoso-berkah":
    "7039338ec2fa8ac649760ddd8404b711b207479377c846d41d5d24b7b21beb97",
};

export const BONDOWOSO_STREAM_HEADERS: Record<string, string> = {
  "User-Agent": USER_AGENT,
  Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
  Referer: BONDOWOSO_SOURCE_PAGE_URL,
  Origin: BONDOWOSO_ORIGIN_URL,
};
