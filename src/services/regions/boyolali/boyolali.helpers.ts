import { CctvCamera } from "@dataTypes/cctv.types";
import {
  BOYOLALI_REGION_CODE,
  BOYOLALI_SOURCE_PAGE_URL,
} from "./boyolali.constants";
import { BoyolaliDeviceItem } from "./boyolali.types";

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

export const mapBoyolaliCameras = (
  items: BoyolaliDeviceItem[]
): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    if (
      item.isactive !== undefined &&
      item.isactive !== null &&
      String(item.isactive) !== "1" &&
      item.isactive !== true
    ) {
      continue;
    }

    const id = cleanText(item.id);
    const streamUrl = cleanText(item.url);
    if (!id || !streamUrl || !/^https?:\/\//i.test(streamUrl)) continue;
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    const kecamatan = cleanText(item.kecamatan);

    cameras.push({
      id,
      region: BOYOLALI_REGION_CODE,
      name: cleanText(item.device) || id,
      lat: parseCoordinate(item.latitude, -90, 90),
      lng: parseCoordinate(item.longitude, -180, 180),
      streamUrl,
      sourcePageUrl: BOYOLALI_SOURCE_PAGE_URL,
      agency: kecamatan
        ? `DISKOMINFO KAB. BOYOLALI - ${kecamatan.toUpperCase()}`
        : "DISKOMINFO KAB. BOYOLALI",
      raw: kecamatan ? { kecamatan } : undefined,
    });
  }

  return cameras;
};
