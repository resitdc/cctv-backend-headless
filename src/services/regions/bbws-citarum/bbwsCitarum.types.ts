export interface BbwsCitarumRawItem {
  cctvcd?: string | number | null;
  cctvnm?: string | null;
  lon?: number | string | null;
  lat?: number | string | null;
  url?: string | null;
  usecd?: string | null;
  hpdspcd?: string | null;
}

export interface BbwsCitarumApiResponse {
  resultCode?: number;
  resultMsg?: string;
  resultData?: BbwsCitarumRawItem[];
}
