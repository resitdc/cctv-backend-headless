import { CctvCamera } from "@dataTypes/cctv.types";
import {
  KARANGANYAR_ORIGIN_URL,
  KARANGANYAR_REGION_CODE,
  KARANGANYAR_SOURCE_PAGE_URL,
} from "./karanganyar.constants";
import { KaranganyarCctvItem } from "./karanganyar.types";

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

export const mapKaranganyarCameras = (
  items: KaranganyarCctvItem[]
): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    const rawHls = cleanText(item.stream?.hls_url);
    if (!rawHls) continue;

    const id = cleanText(item.slug || item.id);
    if (!id || seenIds.has(id)) continue;
    seenIds.add(id);

    const streamUrl = new URL(rawHls, KARANGANYAR_ORIGIN_URL).toString();
    const lat = parseCoordinate(item.koordinat?.lat, -90, 90);
    const lng = parseCoordinate(item.koordinat?.lng, -180, 180);
    const wilayah = cleanText(item.wilayah);
    const instansi = cleanText(item.instansi);
    const status = cleanText(item.status);
    const deskripsi = cleanText(item.deskripsi);

    cameras.push({
      id,
      region: KARANGANYAR_REGION_CODE,
      name: cleanText(item.nama || item.nama_pendek) || id,
      lat,
      lng,
      streamUrl,
      sourcePageUrl: KARANGANYAR_SOURCE_PAGE_URL,
      agency: instansi || "DISKOMINFO KAB. KARANGANYAR",
      raw: {
        ...(item.id ? { upstreamId: String(item.id) } : {}),
        ...(wilayah ? { wilayah } : {}),
        ...(status ? { status } : {}),
        ...(item.stream?.codec ? { codec: item.stream.codec } : {}),
        ...(item.stream?.resolution
          ? { resolution: item.stream.resolution }
          : {}),
        ...(deskripsi ? { deskripsi } : {}),
      },
    });
  }

  return cameras;
};
