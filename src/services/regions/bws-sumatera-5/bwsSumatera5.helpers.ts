import { CctvCamera } from "@dataTypes/cctv.types";
import {
  BWS_SUM5_REGION_CODE,
  BWS_SUM5_SOURCE_PAGE_URL,
} from "./bwsSumatera5.constants";
import {
  BwsSum5RawCctvItem,
  BwsSum5RawMarkerItem,
} from "./bwsSumatera5.types";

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
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return slug || null;
  } catch {
    return null;
  }
};

export interface DetectedSnapshotImage {
  extension: "jpg" | "png" | "webp";
  mimeType: "image/jpeg" | "image/png" | "image/webp";
}

export const detectSnapshotImageType = (
  buffer: Buffer
): DetectedSnapshotImage | null => {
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

export const mapBwsSum5Cameras = (
  items: BwsSum5RawCctvItem[],
  markers: BwsSum5RawMarkerItem[] = []
): CctvCamera[] => {
  const markerMap = new Map<string, BwsSum5RawMarkerItem>();
  for (const marker of markers) {
    const id = cleanText(marker.id);
    if (id) markerMap.set(id, marker);
  }

  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    const rawUrl = cleanText(item.url);
    if (!rawUrl) continue;

    let streamUrl: string;
    try {
      const parsed = new URL(rawUrl, BWS_SUM5_SOURCE_PAGE_URL);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") continue;
      streamUrl = parsed.toString();
    } catch {
      continue;
    }

    const baseId = extractSlug(streamUrl) || cleanText(item.id) || "";
    if (!baseId) continue;

    let id = baseId;
    let suffix = 2;
    while (seenIds.has(id)) {
      id = `${baseId}-${suffix++}`;
    }
    seenIds.add(id);

    const lat = parseCoordinate(item.latitude, -11, 6);
    const lng = parseCoordinate(item.longitude, 94, 142);
    const hasCoords = lat !== null && lng !== null;

    const stationId = cleanText(item.stationId);
    const marker = stationId ? markerMap.get(stationId) : undefined;
    const watershedName = cleanText(marker?.watershedName);
    const stationType = cleanText(marker?.type);
    const deviceStatus = cleanText(marker?.deviceStatus);
    const rawName = cleanText(item.name) || cleanText(marker?.name) || id;
    const displayName =
      watershedName && !rawName.toLowerCase().includes(watershedName.toLowerCase())
        ? `${rawName} (${watershedName})`
        : rawName;

    cameras.push({
      id,
      region: BWS_SUM5_REGION_CODE,
      name: displayName,
      lat: hasCoords ? lat : null,
      lng: hasCoords ? lng : null,
      streamUrl,
      sourcePageUrl: BWS_SUM5_SOURCE_PAGE_URL,
      agency: "BWS Sumatera V Padang (Higertech)",
      raw: {
        ...(cleanText(item.id) ? { upstreamId: cleanText(item.id) } : {}),
        ...(stationId ? { stationId } : {}),
        ...(stationType ? { stationType } : {}),
        ...(watershedName ? { watershedName } : {}),
        ...(deviceStatus ? { deviceStatus } : {}),
        streamMode: "snapshot",
      },
    });
  }

  return cameras;
};
