import { CctvCamera } from "@dataTypes/cctv.types";
import {
  TANGERANG_KAB_REGION_CODE,
  TANGERANG_KAB_SOURCE_PAGE_URL,
} from "./tangerangKab.constants";
import { TangerangKabCctvItem } from "./tangerangKab.types";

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
  const num = Number(cleanText(value));
  return Number.isFinite(num) ? num : null;
};

const decodeHtmlAttribute = (value: string): string => {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
};

/**
 * Extracts embedded CCTV camera items from the server-rendered `/cctv-map` HTML.
 * Primary source is the Alpine `leafletMap()` script (`cameras: [...]`), with a
 * Livewire `wire:snapshot` attribute fallback.
 */
export const extractTangerangKabCamerasFromHtml = (
  html: string
): TangerangKabCctvItem[] => {
  const scriptMatch = html.match(/cameras\s*:\s*(\[\s*\{[\s\S]*?\}\s*\])/);
  if (scriptMatch) {
    try {
      const parsed = JSON.parse(scriptMatch[1]);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    } catch {
      // Fall through to Livewire snapshot fallback
    }
  }

  const snapshotMatches = [...html.matchAll(/wire:snapshot="([^"]+)"/g)];
  for (const match of snapshotMatches) {
    try {
      const snapshotJson = JSON.parse(decodeHtmlAttribute(match[1]));
      const cameraTuples = snapshotJson?.data?.cameras?.[0];
      if (Array.isArray(cameraTuples)) {
        const items = cameraTuples
          .map((entry: unknown) => (Array.isArray(entry) ? entry[0] : entry))
          .filter(
            (item: any): item is TangerangKabCctvItem =>
              Boolean(item && typeof item === "object" && item.id && item.url)
          );
        if (items.length > 0) {
          return items;
        }
      }
    } catch {
      // Continue checking remaining snapshots
    }
  }

  return [];
};

export const mapTangerangKabCamera = (
  item: TangerangKabCctvItem
): CctvCamera => {
  const id = cleanText(item.id);
  const streamUrl = cleanText(item.url);

  return {
    id,
    region: TANGERANG_KAB_REGION_CODE,
    name: cleanText(item.name),
    lat: parseCoordinate(item.latitude),
    lng: parseCoordinate(item.longitude),
    streamUrl,
    sourcePageUrl: TANGERANG_KAB_SOURCE_PAGE_URL,
    agency: "DISHUB KAB. TANGERANG",
  };
};
