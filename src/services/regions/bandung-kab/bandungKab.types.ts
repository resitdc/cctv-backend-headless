export interface BandungKabCctvItem {
  id: number | string;
  name: string;
  code?: string;
  owner?: string;
  coordinates?: [number, number];
  streamUrl: string;
}
