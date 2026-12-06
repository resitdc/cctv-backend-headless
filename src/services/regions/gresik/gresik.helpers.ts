import { CctvCamera } from "@dataTypes/cctv.types";
import {
  GRESIK_ORIGIN_URL,
  GRESIK_REGION_CODE,
  GRESIK_SOURCE_PAGE_URL,
} from "./gresik.constants";
import { GresikMarkerItem } from "./gresik.types";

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

export const toAbsoluteGresikUrl = (relativeOrAbsolute: string): string => {
  return new URL(relativeOrAbsolute, GRESIK_ORIGIN_URL).toString();
};

export const mapGresikCameras = (items: GresikMarkerItem[]): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    if (cleanText(item.kind).toLowerCase() !== "cctv") continue;

    const id = cleanText(item.marker_id);
    if (!id || seenIds.has(id)) continue;
    seenIds.add(id);

    const locationName = cleanText(item.location_name);
    const status = cleanText(item.status);
    const address = cleanText(item.address);

    cameras.push({
      id,
      region: GRESIK_REGION_CODE,
      name: cleanText(item.name) || locationName || id,
      lat: parseCoordinate(item.latitude, -90, 90),
      lng: parseCoordinate(item.longitude, -180, 180),
      streamUrl: "",
      sourcePageUrl: GRESIK_SOURCE_PAGE_URL,
      agency: locationName
        ? `DISKOMINFO KAB. GRESIK - ${locationName}`
        : "DISKOMINFO KAB. GRESIK",
      raw: {
        streamMode: "on-demand-hls",
        ...(locationName ? { locationName } : {}),
        ...(status ? { status } : {}),
        ...(address ? { address } : {}),
      },
    });
  }

  return cameras;
};
