import { CctvCamera } from "@dataTypes/cctv.types";
import {
  BENGKULU_ORIGIN,
  BENGKULU_REGION_CODE,
  BENGKULU_SOURCE_PAGE_URL,
} from "./bengkulu.constants";
import { BengkuluRawLocationGroup } from "./bengkulu.types";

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

const resolveHttpUrl = (rawUrl: unknown, fallback: string): string | null => {
  const candidate = cleanText(rawUrl) || fallback;
  try {
    const parsed = new URL(candidate, BENGKULU_SOURCE_PAGE_URL);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
};

export const mapBengkuluCameras = (
  groups: BengkuluRawLocationGroup[]
): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const group of groups) {
    const locationName = cleanText(group.name);
    const lat = parseCoordinate(group.lat, -11, 6);
    const lng = parseCoordinate(group.lng, 94, 142);
    const hasCoords = lat !== null && lng !== null;

    const sources = Array.isArray(group.sources) ? group.sources : [];
    for (const source of sources) {
      const id = cleanText(source.id);
      if (!id || seenIds.has(id)) continue;

      const defaultTsUrl = `${BENGKULU_ORIGIN}/api/cctv/${encodeURIComponent(id)}/index.m3u8?mp4=0`;
      const defaultFmp4Url = `${BENGKULU_ORIGIN}/api/cctv/${encodeURIComponent(id)}/index.m3u8`;
      const streamUrl = resolveHttpUrl(
        source.hls_ts || source.hls || source.stream,
        defaultTsUrl
      );
      if (!streamUrl) continue;

      seenIds.add(id);

      const sourceName = cleanText(source.name);
      const label = cleanText(source.label);
      const camCode = cleanText(source.cam);
      const status = cleanText(source.status);
      const fmp4Url = resolveHttpUrl(source.hls || source.stream, defaultFmp4Url);

      let displayName = sourceName || locationName || `CCTV Bengkulu ${id}`;
      if (
        locationName &&
        sourceName &&
        !sourceName.toLowerCase().includes(locationName.toLowerCase())
      ) {
        displayName = `${locationName} - ${sourceName}`;
      }

      cameras.push({
        id,
        region: BENGKULU_REGION_CODE,
        name: displayName,
        lat: hasCoords ? lat : null,
        lng: hasCoords ? lng : null,
        streamUrl,
        sourcePageUrl: BENGKULU_SOURCE_PAGE_URL,
        agency: "Diskominfo Kota Bengkulu",
        raw: {
          ...(locationName ? { locationName } : {}),
          ...(label ? { label } : {}),
          ...(camCode ? { camCode } : {}),
          ...(status ? { status } : {}),
          ...(fmp4Url ? { fmp4StreamUrl: fmp4Url } : {}),
        },
      });
    }
  }

  return cameras;
};
