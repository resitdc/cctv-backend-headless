import { CctvCamera } from "@dataTypes/cctv.types";
import {
  BBWS_C3_REGION_CODE,
  BBWS_C3_SOURCE_PAGE_URL,
} from "./bbwsC3.constants";
import { BbwsC3RawCctvItem, BbwsC3RawMarkerItem } from "./bbwsC3.types";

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

const extractSlug = (rawUrl: string): string | null => {
  try {
    const parsed = new URL(rawUrl);
    const base = parsed.pathname.split("/").pop() || "";
    const slug = base
      .replace(/\.(?:jpe?g|png|webp)$/i, "")
      .replace(/^bbwsc3/i, "")
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return slug || null;
  } catch {
    return null;
  }
};

export interface BbwsC3DetectedImage {
  extension: "jpg" | "png" | "webp";
  mimeType: "image/jpeg" | "image/png" | "image/webp";
}

export const detectBbwsC3ImageType = (
  buffer: Buffer
): BbwsC3DetectedImage | null => {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8) {
    return { extension: "jpg", mimeType: "image/jpeg" };
  }
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { extension: "png", mimeType: "image/png" };
  }
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { extension: "webp", mimeType: "image/webp" };
  }
  return null;
};

export const mapBbwsC3Cameras = (
  entries: Array<{ cctv: BbwsC3RawCctvItem; marker?: BbwsC3RawMarkerItem }>
): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();
  const seenUrls = new Set<string>();

  for (const { cctv, marker } of entries) {
    const rawUrl = cleanText(cctv.url);
    if (!rawUrl) continue;

    let streamUrl: string;
    try {
      const parsed = new URL(rawUrl, BBWS_C3_SOURCE_PAGE_URL);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") continue;
      streamUrl = parsed.toString();
    } catch {
      continue;
    }

    if (seenUrls.has(streamUrl)) continue;
    seenUrls.add(streamUrl);

    const baseId = extractSlug(streamUrl) || cleanText(cctv.id) || "";
    if (!baseId) continue;

    let id = baseId;
    let suffix = 2;
    while (seenIds.has(id)) {
      id = `${baseId}-${suffix++}`;
    }
    seenIds.add(id);

    const lat = parseCoordinate(cctv.latitude ?? marker?.latitude, -11, 6);
    const lng = parseCoordinate(cctv.longitude ?? marker?.longitude, 94, 142);
    const hasCoords = lat !== null && lng !== null;

    const watershedName = cleanText(marker?.watershedName);
    const stationType = cleanText(marker?.type);
    const deviceStatus = cleanText(marker?.deviceStatus);
    const rawName = cleanText(cctv.name) || cleanText(marker?.name) || id;
    const displayName =
      watershedName && !rawName.toLowerCase().includes(watershedName.toLowerCase())
        ? `${rawName} (${watershedName})`
        : rawName;

    cameras.push({
      id,
      region: BBWS_C3_REGION_CODE,
      name: displayName,
      lat: hasCoords ? lat : null,
      lng: hasCoords ? lng : null,
      streamUrl,
      sourcePageUrl: BBWS_C3_SOURCE_PAGE_URL,
      agency: "BBWS Ciujung Cidanau Cidurian (Higertech)",
      raw: {
        ...(cleanText(cctv.id) ? { upstreamId: cleanText(cctv.id) } : {}),
        ...(cleanText(cctv.stationId)
          ? { stationId: cleanText(cctv.stationId) }
          : {}),
        ...(stationType ? { stationType } : {}),
        ...(watershedName ? { watershedName } : {}),
        ...(deviceStatus ? { deviceStatus } : {}),
        streamMode: "snapshot",
      },
    });
  }

  return cameras;
};
