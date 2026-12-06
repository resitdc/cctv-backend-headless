import { CctvCamera } from "@dataTypes/cctv.types";
import {
  CIANJUR_REGION_CODE,
  CIANJUR_SOURCE_PAGE_URL,
} from "./cianjur.constants";
import { CianjurCctvItem } from "./cianjur.types";

const cleanText = (value: unknown): string => {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const normalizeStreamUrl = (value: unknown): string => {
  const cleaned = cleanText(value);
  if (!cleaned || !/^https?:\/\//i.test(cleaned)) return "";
  return cleaned.replace(/\/\s+/g, "/").replace(/\s+/g, "%20");
};

const parseLatLong = (
  latlong: unknown
): { lat: number | null; lng: number | null } => {
  const cleaned = cleanText(latlong);
  if (!cleaned || /rtsp:\/\//i.test(cleaned)) {
    return { lat: null, lng: null };
  }
  const parts = cleaned.split(",").map((part) => Number(part.trim()));
  if (
    parts.length >= 2 &&
    Number.isFinite(parts[0]) &&
    Number.isFinite(parts[1]) &&
    parts[0] >= -90 &&
    parts[0] <= 90 &&
    parts[1] >= -180 &&
    parts[1] <= 180
  ) {
    return { lat: parts[0], lng: parts[1] };
  }
  return { lat: null, lng: null };
};

export const mapCianjurCamera = (item: CianjurCctvItem): CctvCamera => {
  const { lat, lng } = parseLatLong(item.latlong);

  return {
    id: cleanText(item.id),
    region: CIANJUR_REGION_CODE,
    name: cleanText(item.name),
    lat,
    lng,
    streamUrl: normalizeStreamUrl(item.url),
    sourcePageUrl: CIANJUR_SOURCE_PAGE_URL,
    agency: "ATCS DISHUB KAB. CIANJUR",
  };
};
