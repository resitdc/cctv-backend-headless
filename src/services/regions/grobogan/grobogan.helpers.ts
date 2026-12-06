import { CctvCamera } from "@dataTypes/cctv.types";
import {
  GROBOGAN_REGION_CODE,
  GROBOGAN_SOURCE_PAGE_URL,
} from "./grobogan.constants";
import { GroboganCameraItem } from "./grobogan.types";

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

export const extractGroboganExpiryMs = (videoSource: string): number => {
  const fallback = Date.now() + 20 * 60 * 1000;
  try {
    const parsed = new URL(videoSource);
    const expSec = Number(parsed.searchParams.get("exp"));
    if (Number.isFinite(expSec) && expSec > 0) {
      return Math.min(Date.now() + 45 * 60 * 1000, expSec * 1000 - 120_000);
    }
    return fallback;
  } catch {
    return fallback;
  }
};

export const mapGroboganCameras = (items: GroboganCameraItem[]): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    const id = cleanText(item.id);
    const rawSource = cleanText(item.videoSource);
    if (!id || !rawSource || !/^https?:\/\//i.test(rawSource) || seenIds.has(id)) {
      continue;
    }
    seenIds.add(id);

    const lat = parseCoordinate(item.lat, -90, 90);
    const lng = parseCoordinate(item.lng, -180, 180);
    const name = cleanText(item.name) || cleanText(item.location) || `CCTV ${id}`;
    const location = cleanText(item.location);
    const status = cleanText(item.status);
    const description = cleanText(item.description);

    cameras.push({
      id,
      region: GROBOGAN_REGION_CODE,
      name,
      lat,
      lng,
      // Signed ?key=...&exp=... HLS URL is resolved dynamically in memory to avoid stale cache tokens.
      streamUrl: "",
      sourcePageUrl: GROBOGAN_SOURCE_PAGE_URL,
      agency: "DISHUB KAB. GROBOGAN",
      raw: {
        streamMode: "signed-restreamer-hls",
        ...(location ? { location } : {}),
        ...(status ? { status } : {}),
        ...(description ? { description } : {}),
      },
    });
  }

  return cameras;
};
