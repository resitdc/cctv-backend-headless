import { CctvCamera } from "@dataTypes/cctv.types";
import {
  BANYUWANGI_ORIGIN,
  BANYUWANGI_REGION_CODE,
  BANYUWANGI_SOURCE_PAGE_URL,
} from "./banyuwangi.constants";
import { BanyuwangiRawCameraItem } from "./banyuwangi.types";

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

export const mapBanyuwangiCameras = (
  items: BanyuwangiRawCameraItem[]
): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    if (item.public_enabled === false) continue;

    const id = cleanText(item.id);
    if (!id || seenIds.has(id)) continue;
    seenIds.add(id);

    const lat = parseCoordinate(item.location?.latitude, -11, 6);
    const lng = parseCoordinate(item.location?.longitude, 94, 142);
    const hasCoords = lat !== null && lng !== null;

    const name = cleanText(item.name) || cleanText(item.location?.name) || `CCTV Banyuwangi ${id}`;
    const code = cleanText(item.code);
    const status = cleanText(item.status).toLowerCase();
    const streamMode = cleanText(item.stream_mode);
    const district = cleanText(item.location?.district);
    const village = cleanText(item.location?.village);
    const address = cleanText(item.location?.address);
    const category = cleanText(item.category?.name);

    cameras.push({
      id,
      region: BANYUWANGI_REGION_CODE,
      name,
      lat: hasCoords ? lat : null,
      lng: hasCoords ? lng : null,
      streamUrl: `${BANYUWANGI_ORIGIN}/media/${encodeURIComponent(id)}/index.m3u8`,
      sourcePageUrl: `${BANYUWANGI_SOURCE_PAGE_URL}cctv/${encodeURIComponent(id)}`,
      agency: "Diskominfo & Persandian Kabupaten Banyuwangi",
      raw: {
        ...(code ? { code } : {}),
        ...(status ? { status } : {}),
        ...(streamMode ? { streamMode } : {}),
        ...(category ? { category } : {}),
        ...(district ? { district } : {}),
        ...(village ? { village } : {}),
        ...(address ? { address } : {}),
      },
    });
  }

  return cameras;
};
