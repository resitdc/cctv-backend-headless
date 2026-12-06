import { CctvCamera } from "@dataTypes/cctv.types";
import {
  KENDAL_ORIGIN_URL,
  KENDAL_REGION_CODE,
  KENDAL_SOURCE_PAGE_URL,
} from "./kendal.constants";
import { KendalCameraItem } from "./kendal.types";

const cleanText = (value: unknown): string => {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

export const mapKendalCameras = (items: KendalCameraItem[]): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    const id = cleanText(item.id);
    if (!id || seenIds.has(id)) continue;
    seenIds.add(id);

    const streamType = cleanText(item.type).toLowerCase() || "mjpeg";
    const rawStreamUrl = cleanText(item.stream_url);
    const streamUrl =
      streamType === "mjpeg"
        ? `${KENDAL_ORIGIN_URL}/api/stream/${encodeURIComponent(id)}`
        : rawStreamUrl
          ? new URL(rawStreamUrl, KENDAL_ORIGIN_URL).toString()
          : "";

    if (!streamUrl) continue;

    const status = cleanText(item.health?.status) || "unknown";

    cameras.push({
      id,
      region: KENDAL_REGION_CODE,
      name: cleanText(item.name) || id,
      lat: null,
      lng: null,
      streamUrl,
      sourcePageUrl: KENDAL_SOURCE_PAGE_URL,
      agency: "DISHUB KAB. KENDAL",
      raw: {
        streamType,
        status,
      },
    });
  }

  return cameras;
};
