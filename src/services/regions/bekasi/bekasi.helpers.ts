import { CctvCamera } from "@dataTypes/cctv.types";
import {
  BEKASI_ORIGIN_URL,
  BEKASI_REGION_CODE,
  BEKASI_SOURCE_PAGE_URL,
} from "./bekasi.constants";
import { BekasiCctvItem } from "./bekasi.types";

const cleanText = (value: unknown): string => {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

export const toAbsoluteBekasiStreamUrl = (streamPath: unknown): string => {
  const cleaned = cleanText(streamPath);
  if (!cleaned) return "";
  if (/^https?:\/\//i.test(cleaned)) {
    return cleaned;
  }
  const normalized = cleaned.startsWith("/") ? cleaned : `/${cleaned}`;
  return `${BEKASI_ORIGIN_URL}${normalized}`;
};

export const mapBekasiCamera = (item: BekasiCctvItem): CctvCamera => {
  const id = cleanText(item.name);
  const title = cleanText(item.title) || id.replace(/_/g, " ");
  const status = cleanText(item.status);
  const pic = cleanText(item.pic);

  return {
    id,
    region: BEKASI_REGION_CODE,
    name: title,
    lat: null,
    lng: null,
    streamUrl: toAbsoluteBekasiStreamUrl(item.stream),
    sourcePageUrl: BEKASI_SOURCE_PAGE_URL,
    agency: "DISKOMINFOTANDI KOTA BEKASI",
    raw: {
      ...(status ? { status } : {}),
      ...(pic ? { thumbnailUrl: pic } : {}),
    },
  };
};
