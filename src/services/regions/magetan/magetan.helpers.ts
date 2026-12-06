import { CctvCamera } from "@dataTypes/cctv.types";
import {
  MAGETAN_REGION_CODE,
  MAGETAN_SOURCE_PAGE_URL,
} from "./magetan.constants";
import { MagetanRawTuple } from "./magetan.types";

const parseCoordinate = (
  value: string | number | undefined,
  min: number,
  max: number
): number | null => {
  if (value === undefined || value === null || value === "") return null;
  const num = Number(String(value).trim());
  if (!Number.isFinite(num) || num === 0 || num < min || num > max) {
    return null;
  }
  return num;
};

const normalizeStreamUrl = (rawUrl: string): string | null => {
  // Normalize stray backslashes (e.g. `https://saranganvision.my.id:842\stream19\file.m3u8`)
  const fixed = rawUrl.trim().replace(/\\/g, "/");
  if (!/^https?:\/\/.+\.m3u8(?:\?|$)/i.test(fixed)) {
    return null;
  }
  try {
    return new URL(fixed).toString();
  } catch {
    return null;
  }
};

const extractStreamSlug = (streamUrl: string): string | null => {
  const match = streamUrl.match(/\/([^/]+)\/file\.m3u8(?:\?|$)/i);
  return match?.[1]?.trim().toLowerCase() || null;
};

export const parseMagetanCamerasFromHtml = (html: string): CctvCamera[] => {
  const match = html.match(/loadCCTVLocations\(\s*(\[[\s\S]*?\])\s*\)/);
  if (!match?.[1]) {
    return [];
  }

  let items: MagetanRawTuple[];
  try {
    items = JSON.parse(match[1]) as MagetanRawTuple[];
  } catch {
    return [];
  }

  if (!Array.isArray(items)) {
    return [];
  }

  const seenIds = new Set<string>();
  const cameras: CctvCamera[] = [];

  items.forEach((entry, idx) => {
    if (!Array.isArray(entry) || entry.length < 4) return;

    const streamUrl = normalizeStreamUrl(String(entry[3] ?? ""));
    if (!streamUrl) return;

    const baseId = extractStreamSlug(streamUrl) || `cam-${idx + 1}`;
    let id = baseId;
    let suffix = 2;
    while (seenIds.has(id)) {
      id = `${baseId}-${suffix++}`;
    }
    seenIds.add(id);

    const name =
      String(entry[2] ?? "").replace(/\s+/g, " ").trim() ||
      `CCTV Magetan ${idx + 1}`;
    const lat = parseCoordinate(entry[0], -11, 6);
    const lng = parseCoordinate(entry[1], 94, 142);

    cameras.push({
      id,
      region: MAGETAN_REGION_CODE,
      name,
      lat: lat !== null && lng !== null ? lat : null,
      lng: lat !== null && lng !== null ? lng : null,
      streamUrl,
      sourcePageUrl: MAGETAN_SOURCE_PAGE_URL,
      agency: "Diskominfo Kabupaten Magetan (Sarangan Vision)",
      raw: {
        streamSlug: baseId,
      },
    });
  });

  return cameras;
};
