import { CctvCamera } from "@dataTypes/cctv.types";
import {
  PALEMBANG_ORIGIN,
  PALEMBANG_REGION_CODE,
  PALEMBANG_SOURCE_PAGE_URL,
} from "./palembang.constants";
import { PalembangRawCamera } from "./palembang.types";

const parseCoordinate = (
  value: unknown,
  min: number,
  max: number
): number | null => {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  const num = Number(value);
  if (!Number.isFinite(num) || num === 0 || num < min || num > max) {
    return null;
  }
  return num;
};

export const mapPalembangCameras = (
  items: PalembangRawCamera[]
): CctvCamera[] => {
  const seenIds = new Set<string>();
  const cameras: CctvCamera[] = [];

  for (const item of items) {
    const id = String(item?._id ?? "").trim();
    if (!id || seenIds.has(id)) {
      continue;
    }
    if (item.playback_available === false) {
      continue;
    }
    seenIds.add(id);

    const name =
      String(item.cctv_title ?? "").trim() ||
      String(item.cctv_id ?? "").trim() ||
      `CCTV Palembang ${id}`;

    // GeoJSON Point coordinates are [longitude, latitude]
    const coords = Array.isArray(item.location?.coordinates)
      ? item.location?.coordinates
      : null;
    const lng = coords ? parseCoordinate(coords[0], 94, 142) : null;
    const lat = coords ? parseCoordinate(coords[1], -11, 6) : null;

    const agency =
      String(item.cctv_opd?.nama_opd ?? "").trim() ||
      "Diskominfo Kota Palembang";

    cameras.push({
      id,
      region: PALEMBANG_REGION_CODE,
      name,
      lat: lat !== null && lng !== null ? lat : null,
      lng: lat !== null && lng !== null ? lng : null,
      streamUrl: `${PALEMBANG_ORIGIN}/api/cctv/${encodeURIComponent(id)}/playback/index.m3u8`,
      sourcePageUrl: PALEMBANG_SOURCE_PAGE_URL,
      agency,
      raw: {
        cctvId: item.cctv_id || null,
        category: item.cctv_category || null,
        description: item.cctv_desc || null,
        status: item.cctv_status || null,
        isOnline: Boolean(item.is_online),
        playbackAvailable: true,
      },
    });
  }

  return cameras;
};
