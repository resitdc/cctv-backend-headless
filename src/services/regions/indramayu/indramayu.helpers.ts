import { CctvCamera } from "@dataTypes/cctv.types";
import {
  INDRAMAYU_HLS_BASE_URL,
  INDRAMAYU_REGION_CODE,
  INDRAMAYU_SOURCE_PAGE_URL,
} from "./indramayu.constants";
import { IndramayuStreamItem } from "./indramayu.types";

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

export const parseIndramayuCamerasFromHtml = (html: string): CctvCamera[] => {
  const match = html.match(/const\s+allStreams\s*=\s*(\[[\s\S]*?\]);/);
  if (!match?.[1]) {
    return [];
  }

  const items = JSON.parse(match[1]) as IndramayuStreamItem[];
  if (!Array.isArray(items)) {
    return [];
  }

  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    if (item.enabled === false || item.enabled === 0) continue;

    const mtxPath = cleanText(item.mediamtx_path);
    const rawHls = cleanText(item.hls_url);
    const streamUrl =
      rawHls && /^https?:\/\//i.test(rawHls)
        ? rawHls
        : mtxPath
          ? `${INDRAMAYU_HLS_BASE_URL}/${encodeURIComponent(mtxPath)}/index.m3u8`
          : "";
    if (!streamUrl) continue;

    const id = mtxPath || cleanText(item.id);
    if (!id || seenIds.has(id)) continue;
    seenIds.add(id);

    const lat = parseCoordinate(item.latitude, -90, 90);
    const lng = parseCoordinate(item.longitude, -180, 180);
    const name = cleanText(item.name) || cleanText(item.location) || id;
    const location = cleanText(item.location);
    const kecamatan = cleanText(item.kecamatan?.name);
    const category = cleanText(item.category?.name);
    const manager = cleanText(item.manager?.name || item.group);

    cameras.push({
      id,
      region: INDRAMAYU_REGION_CODE,
      name,
      lat,
      lng,
      streamUrl,
      sourcePageUrl: INDRAMAYU_SOURCE_PAGE_URL,
      agency: manager
        ? `DISKOMINFO KAB. INDRAMAYU - ${manager.toUpperCase()}`
        : "DISKOMINFO KAB. INDRAMAYU",
      // Exclude internal rtsp_url / LAN IPs from persisted metadata.
      raw: {
        upstreamId: item.id ?? null,
        mediamtxPath: mtxPath || null,
        ...(location ? { location } : {}),
        ...(kecamatan ? { kecamatan } : {}),
        ...(category ? { category } : {}),
      },
    });
  }

  return cameras;
};
