import { CctvCamera } from "@dataTypes/cctv.types";
import {
  TEMANGGUNG_REGION_CODE,
  TEMANGGUNG_SOURCE_PAGE_URL,
  TEMANGGUNG_STREAM_BASE_URL,
} from "./temanggung.constants";
import {
  TemanggungMapApiResponse,
  TemanggungRawCameraItem,
} from "./temanggung.types";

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

export const extractTemanggungItems = (
  payload: TemanggungMapApiResponse | TemanggungRawCameraItem[] | null | undefined
): TemanggungRawCameraItem[] => {
  if (Array.isArray(payload)) {
    return payload;
  }
  if (payload && Array.isArray(payload.data)) {
    return payload.data;
  }
  return [];
};

export const mapTemanggungCameras = (
  items: TemanggungRawCameraItem[]
): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    const id = cleanText(item.id);
    if (!id || seenIds.has(id)) continue;
    seenIds.add(id);

    const name = cleanText(item.name) || id;
    const lat = parseCoordinate(item.latitude, -90, 90);
    const lng = parseCoordinate(item.longitude, -180, 180);
    const status = cleanText(item.status).toLowerCase();

    cameras.push({
      id,
      region: TEMANGGUNG_REGION_CODE,
      name,
      lat,
      lng,
      streamUrl: `${TEMANGGUNG_STREAM_BASE_URL}/${encodeURIComponent(id)}/index.m3u8`,
      sourcePageUrl: TEMANGGUNG_SOURCE_PAGE_URL,
      agency: "DINKOMINFO KAB. TEMANGGUNG",
      raw: {
        ...(status ? { status } : {}),
      },
    });
  }

  return cameras;
};
