import { CctvCamera } from "@dataTypes/cctv.types";
import {
  TASIKMALAYA_REGION_CODE,
  TASIKMALAYA_SOURCE_PAGE_URL,
} from "./tasikmalaya.constants";
import { TasikmalayaCctvItem } from "./tasikmalaya.types";

const cleanText = (value: unknown): string => {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const parseCoordinate = (value: unknown): number | null => {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  const cleaned = cleanText(value);
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
};

/**
 * Extracts the server-rendered `var cctv = { ... };` dictionary from
 * `https://atcs.tasikmalayakota.go.id/` which combines both Kota and Nasional roads.
 */
export const extractTasikmalayaCamerasFromHtml = (
  html: string
): TasikmalayaCctvItem[] => {
  const match = html.match(/var\s+cctv\s*=\s*(\{[\s\S]*?\})\s*;/);
  if (!match) {
    return [];
  }

  try {
    const parsed = JSON.parse(match[1]) as Record<string, TasikmalayaCctvItem>;
    if (!parsed || typeof parsed !== "object") {
      return [];
    }
    return Object.values(parsed).filter(
      (item): item is TasikmalayaCctvItem =>
        Boolean(item && typeof item === "object" && item.id && item.link)
    );
  } catch {
    return [];
  }
};

export const mapTasikmalayaCamera = (
  item: TasikmalayaCctvItem
): CctvCamera => {
  const roadStatus = cleanText(item.jalan_status);
  const cameraType = cleanText(item.jenis);

  return {
    id: cleanText(item.id),
    region: TASIKMALAYA_REGION_CODE,
    name: cleanText(item.nama),
    lat: parseCoordinate(item.lokasi_lat),
    lng: parseCoordinate(item.lokasi_lng),
    streamUrl: cleanText(item.link),
    sourcePageUrl: TASIKMALAYA_SOURCE_PAGE_URL,
    agency: "ATCS KOTA TASIKMALAYA",
    raw: {
      ...(roadStatus ? { roadStatus } : {}),
      ...(cameraType ? { cameraType } : {}),
    },
  };
};
