export interface BekasiCctvItem {
  name: string;
  title: string;
  stream: string;
  pic?: string | null;
  status?: string | null;
}

export interface BekasiApiResponse {
  status: string;
  message?: string;
  data: BekasiCctvItem[];
}
