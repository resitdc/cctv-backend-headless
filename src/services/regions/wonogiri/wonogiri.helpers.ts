import { CctvCamera } from "@dataTypes/cctv.types";
import {
  WONOGIRI_REGION_CODE,
  WONOGIRI_SOURCE_PAGE_URL,
} from "./wonogiri.constants";
import { WonogiriMapItem } from "./wonogiri.types";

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

const toRestreamerM3u8 = (rawUrl: string): string | null => {
  try {
    const parsed = new URL(rawUrl);
    if (!/^https?:$/i.test(parsed.protocol)) return null;
    if (/\.m3u8(\?.*)?$/i.test(parsed.pathname)) {
      return parsed.toString();
    }
    const uuidMatch = parsed.pathname.match(/\/([a-f0-9-]{8,})\.html$/i);
    if (uuidMatch?.[1]) {
      return `${parsed.protocol}//${parsed.host}/memfs/${uuidMatch[1]}.m3u8`;
    }
    return null;
  } catch {
    return null;
  }
};

export const parseWonogiriCamerasFromHtml = (html: string): CctvCamera[] => {
  const match = html.match(/var\s+get_map_list\s*=\s*(\[[\s\S]*?\]);/);
  if (!match?.[1]) {
    return [];
  }

  const items = JSON.parse(match[1]) as WonogiriMapItem[];
  if (!Array.isArray(items)) {
    return [];
  }

  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    const fields = item.fields;
    if (!fields) continue;

    const rawWebsite = cleanText(fields.website);
    if (!rawWebsite) continue;

    const streamUrl = toRestreamerM3u8(rawWebsite);
    if (!streamUrl) continue;

    const id = cleanText(item.pk) || `cam-${cameras.length + 1}`;
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    const lat = parseCoordinate(fields.latitude, -90, 90);
    const lng = parseCoordinate(fields.longitude, -180, 180);
    const name = cleanText(fields.nama) || `CCTV ${id}`;
    const address = cleanText(fields.alamat);

    cameras.push({
      id,
      region: WONOGIRI_REGION_CODE,
      name,
      lat,
      lng,
      streamUrl,
      sourcePageUrl: WONOGIRI_SOURCE_PAGE_URL,
      agency: "DISKOMINFO KAB. WONOGIRI",
      raw: {
        playerUrl: rawWebsite,
        ...(address && address !== "-" ? { address } : {}),
      },
    });
  }

  return cameras;
};
