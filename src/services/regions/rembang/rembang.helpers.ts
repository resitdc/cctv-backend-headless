import { CctvCamera } from "@dataTypes/cctv.types";
import {
  REMBANG_ORIGIN,
  REMBANG_REGION_CODE,
  REMBANG_SOURCE_PAGE_URL,
} from "./rembang.constants";
import { RembangApiResponse, RembangRawCameraItem } from "./rembang.types";

const cleanText = (value: unknown): string => {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const isFlagTrue = (value: unknown): boolean => {
  if (typeof value === "boolean") return value;
  const num = Number(value);
  return Number.isFinite(num) && num === 1;
};

const extractSlugFromPreview = (imagePreview: unknown): string | null => {
  const url = cleanText(imagePreview);
  if (!url) return null;
  const match = url.match(/\/([^/]+)\/images\//i);
  const slug = match?.[1]?.trim();
  if (!slug || !/^[a-zA-Z0-9_-]+$/.test(slug)) {
    return null;
  }
  return slug;
};

const parseCoordinatePair = (
  coordinate: unknown
): { lat: number | null; lng: number | null } => {
  const raw = cleanText(coordinate);
  if (!raw) return { lat: null, lng: null };

  const parts = raw.split(",").map((part) => Number(part.trim()));
  if (parts.length !== 2) return { lat: null, lng: null };

  const [lat, lng] = parts;
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat === 0 ||
    lng === 0 ||
    lat < -11 ||
    lat > 6 ||
    lng < 94 ||
    lng > 142
  ) {
    return { lat: null, lng: null };
  }

  return { lat, lng };
};

export const extractRembangItems = (
  payload: RembangApiResponse | RembangRawCameraItem[] | null | undefined
): RembangRawCameraItem[] => {
  if (Array.isArray(payload)) {
    return payload;
  }
  if (payload && Array.isArray(payload.data)) {
    return payload.data;
  }
  return [];
};

export const mapRembangCameras = (
  items: RembangRawCameraItem[]
): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    // Strictly keep only online cameras: offline Rembang streams serve a
    // looping "CCTV OFFLINE" banner video instead of live footage.
    if (!isFlagTrue(item.is_online)) continue;
    if (
      item.is_active !== undefined &&
      item.is_active !== null &&
      !isFlagTrue(item.is_active)
    ) {
      continue;
    }

    const slug = extractSlugFromPreview(item.image_preview);
    if (!slug || seenIds.has(slug)) continue;
    seenIds.add(slug);

    const { lat, lng } = parseCoordinatePair(item.coordinate);
    const name = cleanText(item.name) || slug;
    const creator = cleanText(item.creator);
    const description = cleanText(item.description);
    const uuid = cleanText(item.uuid);
    const imagePreview = cleanText(item.image_preview);

    const agency = creator
      ? /rembang/i.test(creator)
        ? creator
        : `${creator} Kab. Rembang`
      : "Dinkominfo Kab. Rembang";

    cameras.push({
      id: slug,
      region: REMBANG_REGION_CODE,
      name,
      lat,
      lng,
      streamUrl: `${REMBANG_ORIGIN}/${encodeURIComponent(slug)}/hls/live.stream.m3u8`,
      sourcePageUrl: REMBANG_SOURCE_PAGE_URL,
      agency,
      raw: {
        ...(uuid ? { uuid } : {}),
        slug,
        isOnline: true,
        ...(description ? { description } : {}),
        ...(imagePreview ? { imagePreview } : {}),
      },
    });
  }

  return cameras;
};
