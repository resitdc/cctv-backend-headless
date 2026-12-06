import { CctvCamera } from "@dataTypes/cctv.types";
import {
  KLATEN_REGION_CODE,
  KLATEN_SOURCE_PAGE_URL,
} from "./klaten.constants";
import { KlatenCameraItem } from "./klaten.types";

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
  const cleaned = String(value).trim();
  if (!cleaned || cleaned === "-") return null;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num === 0 || num < min || num > max) {
    return null;
  }
  return num;
};

export const mapKlatenCameras = (items: KlatenCameraItem[]): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    const id = cleanText(item.id);
    const streamUrl = cleanText(item.url_stream);
    if (!id || !streamUrl || !/^https?:\/\//i.test(streamUrl)) continue;
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    const groupName = cleanText(item.camera_group?.name || item.location);

    cameras.push({
      id,
      region: KLATEN_REGION_CODE,
      name: cleanText(item.name) || groupName || id,
      lat: parseCoordinate(item.latitude, -90, 90),
      lng: parseCoordinate(item.longitude, -180, 180),
      streamUrl,
      sourcePageUrl: KLATEN_SOURCE_PAGE_URL,
      agency: groupName
        ? `PEMKAB KLATEN - ${groupName}`
        : "PEMKAB KLATEN",
    });
  }

  return cameras;
};
