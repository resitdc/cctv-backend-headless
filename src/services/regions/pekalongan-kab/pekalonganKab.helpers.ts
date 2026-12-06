import { CctvCamera } from "@dataTypes/cctv.types";
import {
  PEKALONGAN_KAB_REGION_CODE,
  PEKALONGAN_KAB_SOURCE_PAGE_URL,
} from "./pekalonganKab.constants";
import { PekalonganKabCameraItem } from "./pekalonganKab.types";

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

const normalizeHlsUrl = (rawUrl: string): string | null => {
  const trimmed = rawUrl.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  if (/\.m3u8(\?.*)?$/i.test(trimmed)) return trimmed;
  return `${trimmed.replace(/\/+$/, "")}/index.m3u8`;
};

export const mapPekalonganKabCameras = (
  items: PekalonganKabCameraItem[]
): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    const status = cleanText(item.status).toLowerCase();
    if (status && status !== "aktif" && status !== "active" && status !== "online") {
      continue;
    }

    const id = cleanText(item.id);
    const streamUrl = normalizeHlsUrl(String(item.stream_url ?? ""));
    if (!id || !streamUrl || seenIds.has(id)) continue;
    seenIds.add(id);

    const lat = parseCoordinate(item.latitude, -90, 90);
    const lng = parseCoordinate(item.longitude, -180, 180);
    const name = cleanText(item.nama) || `CCTV ${id}`;
    const address = cleanText(item.alamat);
    const kecamatan = cleanText(item.kecamatan);

    cameras.push({
      id,
      region: PEKALONGAN_KAB_REGION_CODE,
      name,
      lat,
      lng,
      streamUrl,
      sourcePageUrl: PEKALONGAN_KAB_SOURCE_PAGE_URL,
      agency: kecamatan
        ? `DINKOMINFO KAB. PEKALONGAN - ${kecamatan.toUpperCase()}`
        : "DINKOMINFO KAB. PEKALONGAN",
      raw: {
        ...(address ? { address } : {}),
        ...(kecamatan ? { kecamatan } : {}),
        ...(status ? { status } : {}),
      },
    });
  }

  return cameras;
};
