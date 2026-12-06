import { CctvCamera } from "@dataTypes/cctv.types";
import {
  SALATIGA_REGION_CODE,
  SALATIGA_SOURCE_PAGE_URL,
} from "./salatiga.constants";
import { SalatigaCameraItem } from "./salatiga.types";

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

const extractBalancedJsonArray = (
  source: string,
  markerRegex: RegExp
): string | null => {
  const match = markerRegex.exec(source);
  if (!match) return null;

  const startIdx = source.indexOf("[", match.index);
  if (startIdx === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = startIdx; i < source.length; i++) {
    const ch = source[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === "[") {
      depth++;
    } else if (ch === "]") {
      depth--;
      if (depth === 0) {
        return source.slice(startIdx, i + 1);
      }
    }
  }

  return null;
};

export const withCookieCheckParam = (rawUrl: string): string => {
  const parsed = new URL(rawUrl);
  parsed.searchParams.set("cookieCheck", "1");
  return parsed.toString();
};

export const parseSalatigaCamerasFromHtml = (html: string): CctvCamera[] => {
  const anchorIdx = html.indexOf("window.__CCTV__");
  const slice = anchorIdx >= 0 ? html.slice(anchorIdx) : html;

  const jsonPayload = extractBalancedJsonArray(slice, /\bcams\s*:/);
  if (!jsonPayload) {
    return [];
  }

  const parsed = JSON.parse(jsonPayload);
  if (!Array.isArray(parsed)) {
    return [];
  }

  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of parsed as SalatigaCameraItem[]) {
    const id = cleanText(item.id);
    const streamUrl = cleanText(item.tautan);
    if (!id || !streamUrl || !/^https?:\/\//i.test(streamUrl)) continue;
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    const nama = cleanText(item.nama);
    const lokasi = cleanText(item.lokasi);
    const grup = cleanText(item.grup);
    const pengelola = cleanText(item.pengelola);

    const displayName =
      lokasi && nama && !nama.toLowerCase().includes(lokasi.toLowerCase())
        ? `${lokasi} - ${nama}`
        : nama || lokasi || id;

    cameras.push({
      id,
      region: SALATIGA_REGION_CODE,
      name: displayName,
      lat: parseCoordinate(item.lat, -90, 90),
      lng: parseCoordinate(item.lng, -180, 180),
      streamUrl,
      sourcePageUrl: SALATIGA_SOURCE_PAGE_URL,
      agency: pengelola
        ? `PEMKOT SALATIGA - ${pengelola.toUpperCase()}`
        : "PEMKOT SALATIGA",
      raw: {
        ...(grup ? { grup } : {}),
        ...(lokasi ? { lokasi } : {}),
      },
    });
  }

  return cameras;
};
