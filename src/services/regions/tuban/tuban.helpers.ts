import { CctvCamera } from "@dataTypes/cctv.types";
import {
  TUBAN_ORIGIN_URL,
  TUBAN_REGION_CODE,
  TUBAN_SOURCE_PAGE_URL,
} from "./tuban.constants";
import { TubanGeoJsonFeature } from "./tuban.types";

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

export const toAbsoluteTubanUrl = (relativeOrAbsolute: string): string => {
  return new URL(relativeOrAbsolute, TUBAN_ORIGIN_URL).toString();
};

export const mapTubanCameras = (
  features: TubanGeoJsonFeature[]
): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const feature of features) {
    const props = feature.properties;
    if (!props) continue;

    const rawStreamUrl = cleanText(props.stream_url);
    if (!rawStreamUrl) continue;

    const id = cleanText(props.id ?? feature.id);
    if (!id || seenIds.has(id)) continue;
    seenIds.add(id);

    const coords = feature.geometry?.coordinates;
    const lat =
      parseCoordinate(props.lat, -90, 90) ??
      (Array.isArray(coords) ? parseCoordinate(coords[1], -90, 90) : null);
    const lng =
      parseCoordinate(props.lng, -180, 180) ??
      (Array.isArray(coords) ? parseCoordinate(coords[0], -180, 180) : null);

    const lokasi = cleanText(props.lokasi);
    const kecamatan = cleanText(props.kecamatan);
    const desa = cleanText(props.desa);
    const status = cleanText(props.status);

    cameras.push({
      id,
      region: TUBAN_REGION_CODE,
      name: cleanText(props.name) || lokasi || id,
      lat,
      lng,
      streamUrl: "",
      sourcePageUrl: TUBAN_SOURCE_PAGE_URL,
      agency: kecamatan
        ? `DISKOMINFO KAB. TUBAN - ${kecamatan.toUpperCase()}`
        : "DISKOMINFO KAB. TUBAN",
      raw: {
        streamMode: "tokenized-hls-proxy",
        ...(lokasi ? { lokasi } : {}),
        ...(desa ? { desa } : {}),
        ...(kecamatan ? { kecamatan } : {}),
        ...(status ? { status } : {}),
      },
    });
  }

  return cameras;
};
