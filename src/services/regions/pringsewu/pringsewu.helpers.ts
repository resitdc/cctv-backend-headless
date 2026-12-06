import { CctvCamera } from "@dataTypes/cctv.types";
import {
  PRINGSEWU_REGION_CODE,
  PRINGSEWU_SOURCE_PAGE_URL,
  PRINGSEWU_STREAM_ORIGIN,
} from "./pringsewu.constants";
import { PringsewuRawCamera } from "./pringsewu.types";

const extractRestreamerUuid = (
  ...candidates: Array<string | null | undefined>
): string | null => {
  for (const candidate of candidates) {
    if (!candidate) continue;
    const match = candidate.match(
      /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i
    );
    if (match?.[1]) {
      return match[1].toLowerCase();
    }
  }
  return null;
};

export const parsePringsewuCamerasFromHtml = (html: string): CctvCamera[] => {
  const match = html.match(/(?:const|let|var)\s+cctvs\s*=\s*(\[[\s\S]*?\]);/);
  if (!match?.[1]) {
    return [];
  }

  let items: PringsewuRawCamera[];
  try {
    items = JSON.parse(match[1]) as PringsewuRawCamera[];
  } catch {
    return [];
  }

  if (!Array.isArray(items)) {
    return [];
  }

  const seenIds = new Set<string>();
  const cameras: CctvCamera[] = [];

  for (const item of items) {
    const id = String(item?.id ?? "").trim();
    const uuid = extractRestreamerUuid(item?.url, item?.thumbnail);
    if (!id || !uuid || seenIds.has(id)) {
      continue;
    }
    seenIds.add(id);

    const name = String(item.name ?? "").trim() || `CCTV Pringsewu ${id}`;

    cameras.push({
      id,
      region: PRINGSEWU_REGION_CODE,
      name,
      lat: null,
      lng: null,
      streamUrl: `${PRINGSEWU_STREAM_ORIGIN}/memfs/${uuid}.m3u8`,
      sourcePageUrl: PRINGSEWU_SOURCE_PAGE_URL,
      agency: "Diskominfo Kabupaten Pringsewu",
      raw: {
        uuid,
        embedUrl: item.url || null,
        thumbnailUrl: item.thumbnail || null,
      },
    });
  }

  return cameras;
};
