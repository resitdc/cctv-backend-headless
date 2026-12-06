import { CctvCamera } from "@dataTypes/cctv.types";
import {
  KUNINGAN_REGION_CODE,
  KUNINGAN_SOURCE_PAGE_URL,
  KUNINGAN_STREAM_BASE_URL,
} from "./kuningan.constants";
import { KuninganCameraItem } from "./kuningan.types";

const cleanText = (value: unknown): string => {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const parseCoordinate = (value: unknown, min: number, max: number): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(String(value).trim());
  if (!Number.isFinite(num) || num === 0 || num < min || num > max) {
    return null;
  }
  return num;
};

const extractBalancedJsonArray = (source: string, markerRegex: RegExp): string | null => {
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

export const parseKuninganCamerasFromHtml = (html: string): CctvCamera[] => {
  const jsonPayload = extractBalancedJsonArray(
    html,
    /\b(?:const|let|var)\s+camerasData\s*=/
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

  for (const item of parsed as KuninganCameraItem[]) {
    const slug = cleanText(item.slug);
    const id = slug || cleanText(item.id);
    if (!id || !slug || seenIds.has(id)) continue;
    seenIds.add(id);

    const lat = parseCoordinate(item.lat, -90, 90);
    const lng = parseCoordinate(item.lng, -180, 180);
    const agency = cleanText(item.location?.nama) || "PEMKAB KUNINGAN";

    // Intentionally omit raw/rtsp_url so internal LAN RTSP credentials are never cached or exposed.
    cameras.push({
      id,
      region: KUNINGAN_REGION_CODE,
      name: cleanText(item.name) || slug,
      lat,
      lng,
      streamUrl: `${KUNINGAN_STREAM_BASE_URL}/${encodeURIComponent(slug)}/playlist.m3u8`,
      sourcePageUrl: KUNINGAN_SOURCE_PAGE_URL,
      agency,
    });
  }

  return cameras;
};
