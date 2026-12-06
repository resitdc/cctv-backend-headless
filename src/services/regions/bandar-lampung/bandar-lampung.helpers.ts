import { CctvCamera } from "@dataTypes/cctv.types";
import {
  BANDAR_LAMPUNG_ORIGIN,
  BANDAR_LAMPUNG_REGION_CODE,
  BANDAR_LAMPUNG_SOURCE_PAGE_URL,
} from "./bandar-lampung.constants";
import { BandarLampungRawCamera } from "./bandar-lampung.types";

const parseCoordinate = (
  value: number | string | null | undefined,
  min: number,
  max: number
): number | null => {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  const num = Number(String(value).trim());
  if (!Number.isFinite(num) || num === 0 || num < min || num > max) {
    return null;
  }
  return num;
};

/**
 * Normalizes upstream `stream-newseribuwajah.bandarlampungkota.go.id/cctv_{id}/index.m3u8`
 * to the official same-origin proxy path `seribuwajah.bandarlampungkota.go.id/cctv_{id}/index.m3u8`
 * used by the Seribu Wajah frontend (the bare stream subdomain intermittently fails TLS with CF 525).
 */
const normalizeBandarLampungStreamUrl = (
  rawUrl: string | null | undefined,
  id: string
): string => {
  const trimmed = String(rawUrl ?? "").trim();
  if (trimmed) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.hostname === "stream-newseribuwajah.bandarlampungkota.go.id") {
        return `${BANDAR_LAMPUNG_ORIGIN}${parsed.pathname}${parsed.search}`;
      }
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.toString();
      }
    } catch {
      // fall through to deterministic proxy URL
    }
  }

  return `${BANDAR_LAMPUNG_ORIGIN}/cctv_${encodeURIComponent(id)}/index.m3u8`;
};

export const mapBandarLampungCameras = (
  items: BandarLampungRawCamera[]
): CctvCamera[] => {
  const seenIds = new Set<string>();
  const cameras: CctvCamera[] = [];

  for (const item of items) {
    if (item?.isHidden) {
      continue;
    }

    const id = String(item?.id ?? "").trim();
    if (!id || seenIds.has(id)) {
      continue;
    }
    seenIds.add(id);

    const name =
      String(item.name ?? "").trim() || `CCTV Bandar Lampung ${id}`;
    const lat = parseCoordinate(item.latitude, -11, 6);
    const lng = parseCoordinate(item.longitude, 94, 142);

    cameras.push({
      id,
      region: BANDAR_LAMPUNG_REGION_CODE,
      name,
      lat: lat !== null && lng !== null ? lat : null,
      lng: lat !== null && lng !== null ? lng : null,
      streamUrl: normalizeBandarLampungStreamUrl(item.streamUrl, id),
      sourcePageUrl: BANDAR_LAMPUNG_SOURCE_PAGE_URL,
      agency: "Diskominfo Kota Bandar Lampung",
      raw: {
        category: item.category || null,
        address: item.address || null,
        status: item.status || null,
        kelurahan: item.kelurahan?.name || null,
        kecamatan: item.kelurahan?.kecamatan?.name || null,
      },
    });
  }

  return cameras;
};
