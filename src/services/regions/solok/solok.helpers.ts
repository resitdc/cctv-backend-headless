import { CctvCamera } from "@dataTypes/cctv.types";
import {
  SOLOK_REGION_CODE,
  SOLOK_SOURCE_PAGE_URL,
} from "./solok.constants";
import { SolokRawCamera } from "./solok.types";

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

export const parseSolokCamerasFromHtml = (html: string): CctvCamera[] => {
  const match = html.match(/(?:const|let|var)\s+rawData\s*=\s*(\[[\s\S]*?\]);/);
  if (!match?.[1]) {
    return [];
  }

  let items: SolokRawCamera[];
  try {
    items = JSON.parse(match[1]) as SolokRawCamera[];
  } catch {
    return [];
  }

  if (!Array.isArray(items)) {
    return [];
  }

  const seenIds = new Set<string>();
  const cameras: CctvCamera[] = [];

  for (const item of items) {
    const id = String(item?.id_cctv ?? item?.kode_cctv ?? "").trim();
    const streamUrl = String(item?.url_cctv ?? "").trim();
    if (!id || !streamUrl || !/^https?:\/\//i.test(streamUrl) || seenIds.has(id)) {
      continue;
    }
    seenIds.add(id);

    const name =
      String(item.judul_cctv ?? "").trim() ||
      String(item.alamat_cctv ?? "").trim() ||
      `CCTV Solok ${id}`;
    const lat = parseCoordinate(item.lat, -11, 6);
    const lng = parseCoordinate(item.long, 94, 142);

    cameras.push({
      id,
      region: SOLOK_REGION_CODE,
      name,
      lat: lat !== null && lng !== null ? lat : null,
      lng: lat !== null && lng !== null ? lng : null,
      streamUrl,
      sourcePageUrl: SOLOK_SOURCE_PAGE_URL,
      agency: "Diskominfo Kota Solok",
      raw: {
        kode: item.kode_cctv || null,
        slug: item.slug_cctv || null,
        address: item.alamat_cctv || null,
        status: item.status_cctv ?? null,
      },
    });
  }

  return cameras;
};
