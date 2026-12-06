import { CctvCamera } from "@dataTypes/cctv.types";
import {
  GARUT_REGION_CODE,
  GARUT_SOURCE_PAGE_URL,
} from "./garut.constants";
import { GarutCctvItem } from "./garut.types";

const cleanText = (value: unknown): string => {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const slugify = (value: string): string => {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

const extractStreamId = (streamUrl: string, name: string): string => {
  const match = streamUrl.match(/\/mp4\/[^/]+\/([^/]+)\/[^/]+$/i);
  if (match && match[1]) {
    const slug = slugify(decodeURIComponent(match[1]));
    if (slug) return slug;
  }
  return slugify(name);
};

const parseMarkerCoordinates = (
  marker: unknown
): { lat: number | null; lng: number | null } => {
  const cleaned = cleanText(marker);
  if (!cleaned) {
    return { lat: null, lng: null };
  }

  // Marker format can be "lat,lng" or "lat,lng,zoom,bearing,pitch,flag"
  const parts = cleaned.split(",").map((part) => Number(part.trim()));
  if (
    parts.length >= 2 &&
    Number.isFinite(parts[0]) &&
    Number.isFinite(parts[1]) &&
    parts[0] >= -90 &&
    parts[0] <= 90 &&
    parts[1] >= -180 &&
    parts[1] <= 180
  ) {
    return { lat: parts[0], lng: parts[1] };
  }

  return { lat: null, lng: null };
};

export const mapGarutCameras = (items: GarutCctvItem[]): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    const name = cleanText(item.name);
    const streamUrl = cleanText(item.stream);
    if (!streamUrl || !/^https?:\/\//i.test(streamUrl)) continue;

    const baseId = extractStreamId(streamUrl, name);
    if (!baseId) continue;

    let id = baseId;
    let suffix = 2;
    while (seenIds.has(id)) {
      id = `${baseId}-${suffix++}`;
    }
    seenIds.add(id);

    const { lat, lng } = parseMarkerCoordinates(item.marker);

    cameras.push({
      id,
      region: GARUT_REGION_CODE,
      name: name || id,
      lat,
      lng,
      streamUrl,
      sourcePageUrl: GARUT_SOURCE_PAGE_URL,
      agency: "PEMKAB GARUT",
    });
  }

  return cameras;
};
