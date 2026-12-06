import { CctvCamera } from "@dataTypes/cctv.types";
import {
  MALANG_REGION_CODE,
  MALANG_SOURCE_PAGE_URL,
  MALANG_STREAM_BASE_URL,
} from "./malang.constants";
import { MalangCameraItem } from "./malang.types";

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

export const mergeSetCookies = (
  jar: Map<string, string>,
  setCookieHeaders?: string[] | string
): void => {
  if (!setCookieHeaders) return;
  const list = Array.isArray(setCookieHeaders)
    ? setCookieHeaders
    : [setCookieHeaders];

  for (const header of list) {
    const firstPair = header.split(";")[0]?.trim();
    if (!firstPair) continue;
    const eqIndex = firstPair.indexOf("=");
    if (eqIndex <= 0) continue;
    const name = firstPair.slice(0, eqIndex).trim();
    const value = firstPair.slice(eqIndex + 1).trim();
    if (name && value) {
      jar.set(name, value);
    }
  }
};

export const formatCookieJar = (jar: Map<string, string>): string => {
  return Array.from(jar.entries())
    .map(([name, value]) => `${name}=${value}`)
    .join("; ");
};

export const mapMalangCameras = (items: MalangCameraItem[]): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    const streamId = cleanText(item.stream_id);
    const id = cleanText(item.id) || streamId;
    if (!id || !streamId || seenIds.has(id)) continue;
    seenIds.add(id);

    const kecamatan = cleanText(item.nama_kecamatan);
    const address = cleanText(item.address);

    cameras.push({
      id,
      region: MALANG_REGION_CODE,
      name: cleanText(item.name) || id,
      lat: parseCoordinate(item.latitude, -90, 90),
      lng: parseCoordinate(item.longitude, -180, 180),
      streamUrl: `${MALANG_STREAM_BASE_URL}/${encodeURIComponent(streamId)}.m3u8`,
      sourcePageUrl: MALANG_SOURCE_PAGE_URL,
      agency: kecamatan
        ? `DISKOMINFO KOTA MALANG - ${kecamatan}`
        : "DISKOMINFO KOTA MALANG",
      raw: {
        streamId,
        ...(kecamatan ? { kecamatan } : {}),
        ...(address ? { address } : {}),
      },
    });
  }

  return cameras;
};
