import { CctvCamera } from "@dataTypes/cctv.types";
import {
  MAGELANG_DEAD_STREAM_HOSTS,
  MAGELANG_REGION_CODE,
  MAGELANG_SOURCE_PAGE_URL,
} from "./magelang.constants";
import { MagelangLocationItem } from "./magelang.types";

const cleanText = (value: unknown): string => {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const decodeHtmlEntities = (value: string): string => {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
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

const isLiveHost = (urlStr: string): boolean => {
  try {
    const parsed = new URL(urlStr);
    if (!/^https?:$/i.test(parsed.protocol)) return false;
    return !MAGELANG_DEAD_STREAM_HOSTS.has(parsed.host.toLowerCase());
  } catch {
    return false;
  }
};

export const parseMagelangCamerasFromHtml = (html: string): CctvCamera[] => {
  const attrMatch =
    html.match(/data-locations='([^']+)'/i) ||
    html.match(/data-locations="([^"]+)"/i);

  if (!attrMatch?.[1]) {
    return [];
  }

  const rawJson = decodeHtmlEntities(attrMatch[1]);
  const items = JSON.parse(rawJson) as MagelangLocationItem[];
  if (!Array.isArray(items)) {
    return [];
  }

  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    const monitor = item.monitor;
    if (!monitor) continue;
    if (monitor.private === true || monitor.private === 1) continue;

    const streamUrl = cleanText(monitor.hls_link);
    if (!streamUrl || !isLiveHost(streamUrl)) continue;

    const id = cleanText(item.id ?? monitor.id);
    if (!id || seenIds.has(id)) continue;
    seenIds.add(id);

    const lat = parseCoordinate(item.latitude, -90, 90);
    const lng = parseCoordinate(item.longitude, -180, 180);
    const name = cleanText(monitor.name) || cleanText(item.name) || `CCTV ${id}`;
    const address = cleanText(item.address);

    cameras.push({
      id,
      region: MAGELANG_REGION_CODE,
      name,
      lat,
      lng,
      streamUrl,
      sourcePageUrl: MAGELANG_SOURCE_PAGE_URL,
      agency: "DISKOMINSTA KOTA MAGELANG",
      raw: {
        monitorId: monitor.id ?? null,
        locationName: cleanText(item.name),
        ...(address ? { address } : {}),
        ...(item.bearing_degrees !== null && item.bearing_degrees !== undefined
          ? { bearingDegrees: Number(item.bearing_degrees) }
          : {}),
      },
    });
  }

  return cameras;
};
