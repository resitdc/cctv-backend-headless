import { CctvCamera } from "@dataTypes/cctv.types";
import {
  PURWOREJO_REGION_CODE,
  PURWOREJO_SOURCE_PAGE_URL,
  PURWOREJO_STREAM_BASE_URL,
} from "./purworejo.constants";
import {
  PurworejoLocationItem,
  PurworejoVideoItem,
} from "./purworejo.types";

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

const buildPurworejoStreamUrl = (src: string): string => {
  if (/^https?:\/\//i.test(src)) {
    return src;
  }
  const normalized = src.replace(/\.m3u8$/i, "").replace(/^\/+/, "");
  return `${PURWOREJO_STREAM_BASE_URL}/${normalized}.m3u8`;
};

export const mapPurworejoCameras = (
  videos: PurworejoVideoItem[],
  locations: PurworejoLocationItem[]
): CctvCamera[] => {
  const locationByVideoId = new Map<string, PurworejoLocationItem>();
  const locationBySrc = new Map<string, PurworejoLocationItem>();

  for (const loc of locations) {
    if (loc.hidden === true) continue;
    if (typeof loc.linkedVideoId === "string") {
      const id = cleanText(loc.linkedVideoId);
      if (id && !locationByVideoId.has(id)) {
        locationByVideoId.set(id, loc);
      }
    } else if (loc.linkedVideoId && typeof loc.linkedVideoId === "object") {
      const id = cleanText(loc.linkedVideoId._id);
      const src = cleanText(loc.linkedVideoId.src);
      if (id && !locationByVideoId.has(id)) {
        locationByVideoId.set(id, loc);
      }
      if (src && !locationBySrc.has(src)) {
        locationBySrc.set(src, loc);
      }
    }
  }

  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const video of videos) {
    if (video.hidden === true) continue;

    const id = cleanText(video._id);
    const src = cleanText(video.src);
    if (!id || !src || seenIds.has(id)) continue;
    seenIds.add(id);

    const linkedLoc = locationByVideoId.get(id) ?? locationBySrc.get(src);
    const lat = parseCoordinate(linkedLoc?.lat, -90, 90);
    const lng = parseCoordinate(linkedLoc?.lng, -180, 180);

    const title = cleanText(video.title);
    const locName = cleanText(linkedLoc?.name);
    const address = cleanText(video.location);
    const description = cleanText(linkedLoc?.description);

    cameras.push({
      id,
      region: PURWOREJO_REGION_CODE,
      name: title || locName || id,
      lat,
      lng,
      streamUrl: buildPurworejoStreamUrl(src),
      sourcePageUrl: PURWOREJO_SOURCE_PAGE_URL,
      agency: "DISKOMINFOSTATSANDI KAB. PURWOREJO",
      raw: {
        src,
        ...(address ? { address } : {}),
        ...(locName ? { locationName: locName } : {}),
        ...(description ? { description } : {}),
      },
    });
  }

  return cameras;
};
