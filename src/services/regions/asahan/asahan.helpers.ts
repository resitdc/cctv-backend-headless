import { CctvCamera } from "@dataTypes/cctv.types";
import {
  ASAHAN_REGION_CODE,
  ASAHAN_SOURCE_PAGE_URL,
} from "./asahan.constants";

const parseCoordinate = (
  value: string | undefined,
  min: number,
  max: number
): number | null => {
  if (!value) return null;
  const num = Number(value.trim());
  if (!Number.isFinite(num) || num === 0 || num < min || num > max) {
    return null;
  }
  return num;
};

const extractSlug = (streamUrl: string): string | null => {
  const match = streamUrl.match(/\/([^/]+)\.m3u8(?:\?|$)/i);
  return match?.[1]?.trim().toLowerCase() || null;
};

export const parseAsahanCamerasFromHtml = (html: string): CctvCamera[] => {
  const markerRegex =
    /L\.marker\(\[\s*([-0-9.]+)\s*,\s*([-0-9.]+)\s*\]\)[\s\S]*?<b>([\s\S]*?)<\/b>[\s\S]*?src\s*:\s*['"]([^'"]+\.m3u8(?:\?[^'"]*)?)['"]/gi;

  const seenIds = new Set<string>();
  const cameras: CctvCamera[] = [];
  let match: RegExpExecArray | null;
  let index = 0;

  while ((match = markerRegex.exec(html)) !== null) {
    index++;
    const lat = parseCoordinate(match[1], -11, 6);
    const lng = parseCoordinate(match[2], 94, 142);
    const name =
      match[3].replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim() ||
      `CCTV Asahan ${index}`;

    let streamUrl: string;
    try {
      streamUrl = new URL(match[4].trim(), ASAHAN_SOURCE_PAGE_URL).toString();
    } catch {
      continue;
    }

    const baseId = extractSlug(streamUrl) || `cam-${index}`;
    let id = baseId;
    let suffix = 2;
    while (seenIds.has(id)) {
      id = `${baseId}-${suffix++}`;
    }
    seenIds.add(id);

    cameras.push({
      id,
      region: ASAHAN_REGION_CODE,
      name,
      lat: lat !== null && lng !== null ? lat : null,
      lng: lat !== null && lng !== null ? lng : null,
      streamUrl,
      sourcePageUrl: ASAHAN_SOURCE_PAGE_URL,
      agency: "Diskominfo Kabupaten Asahan",
      raw: {
        slug: baseId,
      },
    });
  }

  return cameras;
};
