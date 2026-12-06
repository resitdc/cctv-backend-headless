import { CctvCamera } from "@dataTypes/cctv.types";
import {
  CIREBON_ORIGIN_URL,
  CIREBON_REGION_CODE,
  CIREBON_SOURCE_PAGE_URL,
} from "./cirebon.constants";
import { CirebonCctvItem } from "./cirebon.types";

const cleanText = (value: unknown): string => {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const parseCoordinate = (value: unknown): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
};

export const mapCirebonCamera = (item: CirebonCctvItem): CctvCamera => {
  const slug = cleanText(item.slug);
  const kecamatan = cleanText(item.kecamatan);

  return {
    id: slug,
    region: CIREBON_REGION_CODE,
    name: cleanText(item.name || slug),
    lat: parseCoordinate(item.lat),
    lng: parseCoordinate(item.lon),
    streamUrl: `${CIREBON_ORIGIN_URL}/hls/${encodeURIComponent(slug)}/index.m3u8`,
    sourcePageUrl: CIREBON_SOURCE_PAGE_URL,
    agency: "DKIS KOTA CIREBON",
    raw: {
      ...(kecamatan ? { kecamatan } : {}),
      ...(typeof item.online === "boolean" ? { isOnline: item.online } : {}),
    },
  };
};
