import { CctvCamera } from "@dataTypes/cctv.types";
import {
  KEBUMEN_REGION_CODE,
  KEBUMEN_SOURCE_PAGE_URL,
} from "./kebumen.constants";
import { KebumenCctvItem } from "./kebumen.types";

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

const extractLocationHintFromLegacyLink = (rawLink: string): string => {
  const match = rawLink.match(/video\/([^/]+)\/stream\.m3u8/i);
  if (!match?.[1]) return "";
  return match[1]
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .trim();
};

export const mapKebumenCameras = (items: KebumenCctvItem[]): CctvCamera[] => {
  const publicItems = items.filter((item) => {
    const isActive =
      item.active === undefined ||
      item.active === null ||
      String(item.active) === "1" ||
      item.active === true;
    const isPublic =
      String(item.akses_publik) === "1" || item.akses_publik === true;
    const whepUrl = cleanText(item.cctv_links_mtx);
    return isActive && isPublic && /^https?:\/\//i.test(whepUrl);
  });

  // Track duplicate names (e.g. two "Jl. Soetta" cameras) to disambiguate cleanly.
  const nameCounts = new Map<string, number>();
  for (const item of publicItems) {
    const baseName = cleanText(item.nama).toLowerCase();
    if (baseName) {
      nameCounts.set(baseName, (nameCounts.get(baseName) ?? 0) + 1);
    }
  }

  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of publicItems) {
    const id = cleanText(item.id);
    const streamUrl = cleanText(item.cctv_links_mtx);
    if (!id || !streamUrl || seenIds.has(id)) continue;
    seenIds.add(id);

    const baseName = cleanText(item.nama) || `CCTV Kebumen ${id}`;
    const hint = extractLocationHintFromLegacyLink(cleanText(item.cctv_links));
    const displayName =
      (nameCounts.get(baseName.toLowerCase()) ?? 0) > 1 && hint
        ? `${baseName} (${hint})`
        : baseName;

    const lat = parseCoordinate(item.lat, -90, 90);
    const lng = parseCoordinate(item.long, -180, 180);

    cameras.push({
      id,
      region: KEBUMEN_REGION_CODE,
      name: displayName,
      lat,
      lng,
      streamUrl,
      sourcePageUrl: KEBUMEN_SOURCE_PAGE_URL,
      agency: "DISKOMINFO KAB. KEBUMEN",
      raw: {
        streamMode: "webrtc-whep",
        ...(item.type ? { type: cleanText(item.type) } : {}),
      },
    });
  }

  return cameras;
};
