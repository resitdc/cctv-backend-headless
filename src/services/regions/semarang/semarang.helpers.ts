import { CctvCamera } from "@dataTypes/cctv.types";
import {
  SEMARANG_REGION_CODE,
  SEMARANG_SOURCE_PAGE_URL,
} from "./semarang.constants";
import { SemarangLocationItem } from "./semarang.types";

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

export const extractSemarangCategoryIds = (html: string): string[] => {
  const regex = /cctv_category_id=([0-9a-f-]{36})/gi;
  const ids = new Set<string>();
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    if (match[1]) ids.add(match[1].toLowerCase());
  }
  return Array.from(ids);
};

export const parseSemarangCamerasFromHtml = (html: string): CctvCamera[] => {
  const jsonPayload = extractBalancedJsonArray(
    html,
    /\b(?:var|const|let)\s+cctvs\s*=/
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

  for (const loc of parsed as SemarangLocationItem[]) {
    const lat = parseCoordinate(loc.lat, -90, 90);
    const lng = parseCoordinate(loc.lng, -180, 180);
    const locOwner = cleanText(loc.owner_name);
    const links = Array.isArray(loc.links) ? loc.links : [];

    for (const link of links) {
      const id = cleanText(link.id);
      const streamUrl = cleanText(link.url);
      if (!id || !streamUrl || !/^https?:\/\//i.test(streamUrl)) continue;
      if (seenIds.has(id)) continue;
      seenIds.add(id);

      const linkName = cleanText(link.name);
      const linkOwner = cleanText(link.owner_name);
      const displayName =
        linkName && locOwner && !linkName.toLowerCase().includes(locOwner.toLowerCase()) &&
        !/^dinas\b|^pemkot\b/i.test(locOwner)
          ? `${locOwner} - ${linkName}`
          : linkName || locOwner || id;

      cameras.push({
        id,
        region: SEMARANG_REGION_CODE,
        name: displayName,
        lat,
        lng,
        streamUrl,
        sourcePageUrl: SEMARANG_SOURCE_PAGE_URL,
        agency: linkOwner || "PANTAUSEMAR PEMKOT SEMARANG",
      });
    }
  }

  return cameras;
};
