import { CctvCamera } from "@dataTypes/cctv.types";
import {
  SITUBONDO_REGION_CODE,
  SITUBONDO_SOURCE_PAGE_URL,
} from "./situbondo.constants";
import { SitubondoCameraItem } from "./situbondo.types";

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

export const extractCookiePairHeader = (
  setCookieHeaders?: string[] | string
): string => {
  if (!setCookieHeaders) return "";
  const list = Array.isArray(setCookieHeaders)
    ? setCookieHeaders
    : [setCookieHeaders];
  return list
    .map((entry) => entry.split(";")[0]?.trim())
    .filter(Boolean)
    .join("; ");
};

export const parseSitubondoCamerasFromHtml = (html: string): CctvCamera[] => {
  const jsonPayload = extractBalancedJsonArray(
    html,
    /\b(?:const|let|var)\s+kameraList\s*=/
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

  for (const item of parsed as SitubondoCameraItem[]) {
    const id = cleanText(item.id);
    const name = cleanText(item.nama);
    if (!id || !name || seenIds.has(id)) continue;
    seenIds.add(id);

    const owner = cleanText(item.owner);

    cameras.push({
      id,
      region: SITUBONDO_REGION_CODE,
      name,
      lat: parseCoordinate(item.latitude, -90, 90),
      lng: parseCoordinate(item.longitude, -180, 180),
      streamUrl: "",
      sourcePageUrl: SITUBONDO_SOURCE_PAGE_URL,
      agency: owner
        ? `DISKOMINFO KAB. SITUBONDO - ${owner}`
        : "DISKOMINFO KAB. SITUBONDO",
      raw: {
        streamMode: "tokenized-ll-hls",
        ...(cleanText(item.monitor) ? { monitor: cleanText(item.monitor) } : {}),
      },
    });
  }

  return cameras;
};
