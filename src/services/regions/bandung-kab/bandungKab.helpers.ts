import { CctvCamera } from "@dataTypes/cctv.types";
import {
  BANDUNG_KAB_REGION_CODE,
  BANDUNG_KAB_SOURCE_PAGE_URL,
} from "./bandungKab.constants";
import { BandungKabCctvItem } from "./bandungKab.types";

const cleanText = (value: unknown): string => {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

/**
 * Safely parses the JS array literal `const cctvData = [ { id: 1, ... }, ... ];`
 * from `https://dishub.bandungkab.go.id/cctv/` without executing arbitrary JS.
 */
export const extractBandungKabCamerasFromHtml = (
  html: string
): BandungKabCctvItem[] => {
  const arrayMatch = html.match(/const\s+cctvData\s*=\s*(\[[\s\S]*?\])\s*;/);
  if (!arrayMatch) return [];

  const objectBlocks = arrayMatch[1].match(/\{[^{}]*\}/g) || [];
  const items: BandungKabCctvItem[] = [];

  for (const block of objectBlocks) {
    const idMatch = block.match(/\bid\s*:\s*["']?([^"',}\s]+)["']?/);
    const nameMatch = block.match(/\bname\s*:\s*["']([^"']+)["']/);
    const codeMatch = block.match(/\bcode\s*:\s*["']([^"']*)["']/);
    const ownerMatch = block.match(/\bowner\s*:\s*["']([^"']*)["']/);
    const coordMatch = block.match(
      /\bcoordinates\s*:\s*\[\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\]/
    );
    const streamMatch = block.match(/\bstreamUrl\s*:\s*["']([^"']+)["']/);

    if (!idMatch || !nameMatch || !streamMatch) continue;

    const lat = coordMatch ? Number(coordMatch[1]) : NaN;
    const lng = coordMatch ? Number(coordMatch[2]) : NaN;

    items.push({
      id: idMatch[1],
      name: cleanText(nameMatch[1]),
      code: codeMatch ? cleanText(codeMatch[1]) : undefined,
      owner: ownerMatch ? cleanText(ownerMatch[1]) : undefined,
      coordinates:
        Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : undefined,
      streamUrl: cleanText(streamMatch[1]),
    });
  }

  return items;
};

export const mapBandungKabCamera = (item: BandungKabCctvItem): CctvCamera => {
  const owner = cleanText(item.owner);
  const code = cleanText(item.code);

  return {
    id: cleanText(item.id),
    region: BANDUNG_KAB_REGION_CODE,
    name: cleanText(item.name),
    lat: item.coordinates ? item.coordinates[0] : null,
    lng: item.coordinates ? item.coordinates[1] : null,
    streamUrl: cleanText(item.streamUrl),
    sourcePageUrl: BANDUNG_KAB_SOURCE_PAGE_URL,
    agency: owner
      ? `${owner.toUpperCase()} KAB. BANDUNG`
      : "DISHUB KAB. BANDUNG",
    raw: {
      ...(code ? { code } : {}),
      ...(owner ? { owner } : {}),
    },
  };
};
