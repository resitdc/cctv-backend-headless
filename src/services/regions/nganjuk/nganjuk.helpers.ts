import { CctvCamera } from "@dataTypes/cctv.types";
import {
  NGANJUK_REGION_CODE,
  NGANJUK_SOURCE_PAGE_URL,
} from "./nganjuk.constants";
import { NganjukCctvItem } from "./nganjuk.types";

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

export const normalizeNganjukStreamUrl = (rawUrl: string): string | null => {
  const sanitized = rawUrl.trim().replace(/^(https?:\/\/[^/?#]+):\//i, "$1/");
  if (!/^https?:\/\//i.test(sanitized)) return null;

  if (/\.m3u8(\?.*)?$/i.test(sanitized)) {
    return sanitized;
  }

  try {
    const parsed = new URL(sanitized);
    const streamId = (
      parsed.searchParams.get("name") ||
      parsed.searchParams.get("id") ||
      ""
    ).trim();
    const pathSegments = parsed.pathname.split("/").filter(Boolean);
    const appName = pathSegments[0];

    if (appName && streamId) {
      return `${parsed.protocol}//${parsed.host}/${appName}/streams/${encodeURIComponent(
        streamId
      )}.m3u8`;
    }
    return null;
  } catch {
    return null;
  }
};

export const mapNganjukCameras = (items: NganjukCctvItem[]): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    if (item.active === false || item.active === 0) continue;

    const id = cleanText(item.id);
    const streamUrl = normalizeNganjukStreamUrl(String(item.url ?? ""));
    if (!id || !streamUrl || seenIds.has(id)) continue;
    seenIds.add(id);

    const lat = parseCoordinate(item.latitude, -90, 90);
    const lng = parseCoordinate(item.longtitude ?? item.longitude, -180, 180);
    const name = cleanText(item.name) || cleanText(item.posisi) || `CCTV ${id}`;
    const posisi = cleanText(item.posisi);
    const category = cleanText(item.category?.name);

    cameras.push({
      id,
      region: NGANJUK_REGION_CODE,
      name,
      lat,
      lng,
      streamUrl,
      sourcePageUrl: NGANJUK_SOURCE_PAGE_URL,
      agency: category
        ? `DISKOMINFO KAB. NGANJUK - ${category.toUpperCase()}`
        : "DISKOMINFO KAB. NGANJUK",
      raw: {
        ...(posisi ? { posisi } : {}),
        ...(category ? { category } : {}),
      },
    });
  }

  return cameras;
};
