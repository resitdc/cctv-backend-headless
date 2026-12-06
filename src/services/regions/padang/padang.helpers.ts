import { CctvCamera } from "@dataTypes/cctv.types";
import {
  PADANG_REGION_CODE,
  PADANG_SOURCE_PAGE_URL,
} from "./padang.constants";

const parseCoordinate = (
  value: string | undefined,
  min: number,
  max: number
): number | null => {
  if (!value) return null;
  const num = Number(value.trim());
  if (!Number.isFinite(num) || num === 0 || num < min || num > max) {
    return null;
  }
  return num;
};

const unescapeJsSingleQuote = (value: string): string =>
  value.replace(/\\'/g, "'").replace(/\\"/g, '"').trim();

export const parsePadangCamerasFromHtml = (html: string): CctvCamera[] => {
  const markerBlocks = html
    .split(/(?=marker\[['"]?\d+['"]?\]\s*=\s*L\.marker)/)
    .slice(1);

  const seenIds = new Set<string>();
  const cameras: CctvCamera[] = [];

  for (const block of markerBlocks) {
    const markerMatch = block.match(
      /marker\[['"]?(\d+)['"]?\]\s*=\s*L\.marker\(\[\s*['"]([^'"]+)['"]\s*,\s*['"]([^'"]+)['"]\s*\][^;]*title\s*:\s*['"]((?:\\'|[^'])+)['"]/
    );
    if (!markerMatch) continue;

    const markerId = markerMatch[1];
    const lat = parseCoordinate(markerMatch[2], -11, 6);
    const lng = parseCoordinate(markerMatch[3], 94, 142);
    const locationTitle = unescapeJsSingleQuote(markerMatch[4]);

    // Extract each camera's click handler (source URL + stream-name assignment)
    const streamRegex =
      /<source\s+src="(https:\/\/streamcctv\.padang\.go\.id(?::\d+)?\/stream\/([^/"'\s]+)\/[^"]+\.m3u8)"[^>]*>[\s\S]{0,600}?getElementById\(['"]stream-name['"]\)\.innerHTML\s*=\s*['"]((?:\\'|[^'])+)['"]/g;

    const blockItems: Array<{ id: string; streamUrl: string; rawName: string }> =
      [];
    let match: RegExpExecArray | null;
    while ((match = streamRegex.exec(block)) !== null) {
      const streamUrl = match[1].trim();
      const uuid = match[2].trim();
      const rawName = unescapeJsSingleQuote(match[3]) || locationTitle;
      if (!uuid || seenIds.has(uuid)) continue;
      seenIds.add(uuid);
      blockItems.push({ id: uuid, streamUrl, rawName });
    }

    // Count duplicate names within the same marker so multi-camera locations stay distinguishable
    const nameCounts = new Map<string, number>();
    for (const item of blockItems) {
      const key = item.rawName.toLowerCase();
      nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1);
    }

    const nameIndices = new Map<string, number>();
    for (const item of blockItems) {
      const key = item.rawName.toLowerCase();
      const total = nameCounts.get(key) ?? 1;
      const idx = (nameIndices.get(key) ?? 0) + 1;
      nameIndices.set(key, idx);

      const displayName = total > 1 ? `${item.rawName} #${idx}` : item.rawName;

      cameras.push({
        id: item.id,
        region: PADANG_REGION_CODE,
        name: displayName,
        lat: lat !== null && lng !== null ? lat : null,
        lng: lat !== null && lng !== null ? lng : null,
        streamUrl: item.streamUrl,
        sourcePageUrl: PADANG_SOURCE_PAGE_URL,
        agency: "Diskominfo Kota Padang",
        raw: {
          markerId,
          locationTitle,
          rawName: item.rawName,
        },
      });
    }
  }

  return cameras;
};
