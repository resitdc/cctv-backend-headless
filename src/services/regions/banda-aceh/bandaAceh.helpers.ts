import { CctvCamera } from "@dataTypes/cctv.types";
import {
  BANDA_ACEH_REGION_CODE,
  BANDA_ACEH_SOURCE_PAGE_URL,
} from "./bandaAceh.constants";
import {
  BandaAcehApiResponse,
  BandaAcehRawCameraItem,
} from "./bandaAceh.types";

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

export const deriveBandaAcehStreamUrl = (rawUrl: unknown): string | null => {
  const cleaned = cleanText(rawUrl);
  if (!cleaned) return null;

  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }

    if (/\.m3u8$/i.test(parsed.pathname)) {
      return parsed.toString();
    }

    const htmlMatch = parsed.pathname.match(/^(.*)\/([^/]+)\.html$/i);
    if (!htmlMatch) return null;

    const basePath = htmlMatch[1];
    const uuid = htmlMatch[2];
    parsed.pathname = `${basePath}/memfs/${uuid}.m3u8`;
    parsed.search = "";
    return parsed.toString();
  } catch {
    return null;
  }
};

export const extractBandaAcehItems = (
  payload: BandaAcehApiResponse | BandaAcehRawCameraItem[] | null | undefined
): BandaAcehRawCameraItem[] => {
  if (Array.isArray(payload)) {
    return payload;
  }
  if (payload && Array.isArray(payload.data)) {
    return payload.data;
  }
  return [];
};

export const mapBandaAcehCameras = (
  items: BandaAcehRawCameraItem[]
): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    const id = cleanText(item.id);
    if (!id || seenIds.has(id)) continue;

    const streamUrl = deriveBandaAcehStreamUrl(item.url);
    if (!streamUrl) continue;

    seenIds.add(id);

    const lat = parseCoordinate(item.latitude, -11, 6);
    const lng = parseCoordinate(item.longitude, 94, 142);
    const hasCoords = lat !== null && lng !== null;

    const name = cleanText(item.name) || `CCTV Banda Aceh ${id}`;
    const address = cleanText(item.address);
    const subRegion = cleanText(item.region);
    const agency = cleanText(item.pengelola) || "DISKOMINFOTIK Kota Banda Aceh";

    cameras.push({
      id,
      region: BANDA_ACEH_REGION_CODE,
      name,
      lat: hasCoords ? lat : null,
      lng: hasCoords ? lng : null,
      streamUrl,
      sourcePageUrl: BANDA_ACEH_SOURCE_PAGE_URL,
      agency,
      raw: {
        ...(subRegion ? { area: subRegion } : {}),
        ...(address ? { address } : {}),
        ...(typeof item.is_active === "boolean"
          ? { isActive: item.is_active }
          : {}),
      },
    });
  }

  return cameras;
};
