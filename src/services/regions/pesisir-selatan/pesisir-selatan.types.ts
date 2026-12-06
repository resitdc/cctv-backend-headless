export interface PesisirSelatanRawCamera {
  id?: string | number;
  name?: string | null;
  location?: string | null;
  lat?: string | number | null;
  lng?: string | number | null;
  streamUrl?: string | null;
  status?: string | null;
}

export interface PesisirSelatanApiResponse {
  success?: boolean;
  cameras?: PesisirSelatanRawCamera[];
}
