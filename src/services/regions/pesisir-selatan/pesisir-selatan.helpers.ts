import { CctvCamera } from "@dataTypes/cctv.types";
import {
  PESISIR_SELATAN_REGION_CODE,
  PESISIR_SELATAN_SOURCE_PAGE_URL,
} from "./pesisir-selatan.constants";
import { PesisirSelatanRawCamera } from "./pesisir-selatan.types";

const parseCoordinate = (
  value: string | number | null | undefined,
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

export const mapPesisirSelatanCameras = (
  items: PesisirSelatanRawCamera[]
): CctvCamera[] => {
  const seenIds = new Set<string>();
  const cameras: CctvCamera[] = [];

  for (const item of items) {
    const id = String(item?.id ?? "").trim();
    const streamUrl = String(item?.streamUrl ?? "").trim();
    if (!id || !streamUrl || !/^https?:\/\//i.test(streamUrl) || seenIds.has(id)) {
      continue;
    }
    seenIds.add(id);

    const baseName =
      String(item.name ?? "").trim() || `CCTV Pesisir Selatan ${id}`;
    const location = String(item.location ?? "").trim();
    const displayName =
      location && !baseName.toLowerCase().includes(location.toLowerCase())
        ? `${baseName} - ${location}`
        : baseName;

    const lat = parseCoordinate(item.lat, -11, 6);
    const lng = parseCoordinate(item.lng, 94, 142);

    cameras.push({
      id,
      region: PESISIR_SELATAN_REGION_CODE,
      name: displayName,
      lat: lat !== null && lng !== null ? lat : null,
      lng: lat !== null && lng !== null ? lng : null,
      streamUrl,
      sourcePageUrl: PESISIR_SELATAN_SOURCE_PAGE_URL,
      agency: "Diskominfo Kabupaten Pesisir Selatan",
      raw: {
        name: baseName,
        location: location || null,
        status: item.status || null,
      },
    });
  }

  return cameras;
};
