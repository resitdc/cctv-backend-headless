import { CctvCamera } from "@dataTypes/cctv.types";
import {
  YOGYAKARTA_REGION_CODE,
  YOGYAKARTA_SOURCE_PAGE_URL,
} from "./yogyakarta.constants";
import { YogyakartaCctvItem } from "./yogyakarta.types";

const cleanText = (value: unknown): string => {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const parseCoordinate = (
  value: unknown,
  min: number,
  max: number
): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(String(value).trim());
  if (!Number.isFinite(num) || num === 0 || num < min || num > max) {
    return null;
  }
  return num;
};

const normalizeStreamUrl = (rawUrl: string): string | null => {
  const trimmed = rawUrl.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    // Encode literal spaces present in some Wowza stream paths (e.g. tps-liar).
    return new URL(trimmed.replace(/ /g, "%20")).toString();
  } catch {
    return null;
  }
};

export const mapYogyakartaCameras = (
  items: YogyakartaCctvItem[]
): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    const id = cleanText(item.cctv_id);
    const streamUrl = normalizeStreamUrl(String(item.cctv_link ?? ""));
    if (!id || !streamUrl || seenIds.has(id)) continue;
    seenIds.add(id);

    const lat = parseCoordinate(item.cctv_latitude, -90, 90);
    const lng = parseCoordinate(item.cctv_longitude, -180, 180);
    const name = cleanText(item.cctv_title) || `CCTV ${id}`;
    const kecamatan = cleanText(item.kecamatan_nama);
    const kelurahan = cleanText(item.kelurahan_nama);
    const kampung = cleanText(item.kampung_nama);

    cameras.push({
      id,
      region: YOGYAKARTA_REGION_CODE,
      name,
      lat,
      lng,
      streamUrl,
      sourcePageUrl: YOGYAKARTA_SOURCE_PAGE_URL,
      agency: kecamatan
        ? `DISKOMINFOSAN KOTA YOGYAKARTA - ${kecamatan.toUpperCase()}`
        : "DISKOMINFOSAN KOTA YOGYAKARTA",
      raw: {
        category: item.cctv_category ?? null,
        ...(kecamatan ? { kecamatan } : {}),
        ...(kelurahan ? { kelurahan } : {}),
        ...(kampung ? { kampung } : {}),
      },
    });
  }

  return cameras;
};
