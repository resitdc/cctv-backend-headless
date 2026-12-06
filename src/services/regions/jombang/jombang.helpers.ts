import { CctvCamera } from "@dataTypes/cctv.types";
import {
  JOMBANG_REGION_CODE,
  JOMBANG_SOURCE_PAGE_URL,
} from "./jombang.constants";
import { JombangCameraItem } from "./jombang.types";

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

export const buildJombangSingleFrameUrl = (mjpegUrl: string): string => {
  const parsed = new URL(mjpegUrl);
  parsed.searchParams.set("mode", "single");
  return parsed.toString();
};

export const parseJombangCamerasFromHtml = (html: string): CctvCamera[] => {
  const jsonPayload = extractBalancedJsonArray(
    html,
    /\b(?:const|let|var)\s+cctvData\s*=/
  );
  if (!jsonPayload) {
    return [];
  }

  const parsed = JSON.parse(jsonPayload);
  if (!Array.isArray(parsed)) {
    return [];
  }

  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of parsed as JombangCameraItem[]) {
    const id = cleanText(item.id);
    const streamUrl = cleanText(item.url);
    if (!id || !streamUrl || !/^https?:\/\//i.test(streamUrl)) continue;
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    const kategori = cleanText(item.kategori);
    const status = cleanText(item.status);

    cameras.push({
      id,
      region: JOMBANG_REGION_CODE,
      name: cleanText(item.nama) || id,
      lat: parseCoordinate(item.lat, -90, 90),
      lng: parseCoordinate(item.lng, -180, 180),
      streamUrl,
      sourcePageUrl: JOMBANG_SOURCE_PAGE_URL,
      agency: kategori
        ? `JOMBANG SMART SERVICE - ${kategori}`
        : "JOMBANG SMART SERVICE",
      raw: {
        streamProtocol: "zoneminder-mjpeg",
        ...(kategori ? { kategori } : {}),
        ...(status ? { status } : {}),
      },
    });
  }

  return cameras;
};
