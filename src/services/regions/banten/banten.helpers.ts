import { CctvCamera } from "@dataTypes/cctv.types";
import {
  BANTEN_REGION_CODE,
  BANTEN_SOURCE_PAGE_URL,
  BANTEN_STREAM_BASE_URL,
} from "./banten.constants";
import { BantenRawCameraItem } from "./banten.types";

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

export const mapBantenCameras = (
  items: BantenRawCameraItem[]
): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    const id = cleanText(item.id);
    if (!id || seenIds.has(id)) continue;
    seenIds.add(id);

    const lat = parseCoordinate(item.position?.lat, -11, 6);
    const lng = parseCoordinate(item.position?.lng, 94, 142);
    const hasCoords = lat !== null && lng !== null;

    const rawName = cleanText(item.name) || `CCTV Banten ${id}`;
    const area = cleanText(item.area);
    const address = cleanText(item.address);
    const kondisi = cleanText(item.kondisi);
    const statusText =
      typeof item.status === "string"
        ? cleanText(item.status)
        : cleanText(item.status?.text);

    const displayName =
      area && !rawName.toLowerCase().includes(area.toLowerCase())
        ? `${rawName} (${area})`
        : rawName;

    cameras.push({
      id,
      region: BANTEN_REGION_CODE,
      name: displayName,
      lat: hasCoords ? lat : null,
      lng: hasCoords ? lng : null,
      streamUrl: `${BANTEN_STREAM_BASE_URL}/${encodeURIComponent(id)}/index.m3u8`,
      sourcePageUrl: BANTEN_SOURCE_PAGE_URL,
      agency: "Diskominfo Provinsi Banten",
      raw: {
        ...(area ? { area } : {}),
        ...(address ? { address } : {}),
        ...(statusText ? { status: statusText } : {}),
        ...(kondisi ? { kondisi } : {}),
      },
    });
  }

  return cameras;
};
