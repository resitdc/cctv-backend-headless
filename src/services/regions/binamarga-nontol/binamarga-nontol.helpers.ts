import { CctvCamera } from "@dataTypes/cctv.types";
import {
  BINAMARGA_REGION_CODE,
  BINAMARGA_SOURCE_PAGE_URL,
} from "./binamarga-nontol.constants";

const SUPPORTED_CATEGORIES = new Set(["kemenhub", "ch"]);

const decodeHtml = (value: string): string =>
  value
    .replace(/<br\s*\/?>/gi, " - ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/gi, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

const parseCoordinate = (
  raw: string | undefined,
  min: number,
  max: number
): number | null => {
  if (!raw) return null;
  const num = Number(raw.trim());
  if (!Number.isFinite(num) || num === 0 || num < min || num > max) {
    return null;
  }
  return num;
};

const extractPlayerId = (playerUrl: string, fallback: number): string => {
  const match = playerUrl.match(/\/play-hls\/(\d+)\/([a-z0-9_-]+)/i);
  if (match) {
    return `${match[2].toLowerCase()}-${match[1]}`;
  }
  return `cam-${fallback}`;
};

export const parseBinaMargaCamerasFromHtml = (html: string): CctvCamera[] => {
  const arrMatch = html.match(
    /(?:var|let|const)\s+cctvLocations\s*=\s*(\[[\s\S]*?\]);/
  );
  if (!arrMatch?.[1]) {
    return [];
  }

  const seenIds = new Set<string>();
  const cameras: CctvCamera[] = [];
  const objRegex = /\{[^{}]*\}/g;
  let match: RegExpExecArray | null;
  let index = 0;

  while ((match = objRegex.exec(arrMatch[1])) !== null) {
    index++;
    const block = match[0];
    const category = (
      block.match(/category\s*:\s*['"]([^'"]+)['"]/i)?.[1] || ""
    )
      .trim()
      .toLowerCase();
    if (!SUPPORTED_CATEGORIES.has(category)) {
      continue;
    }

    const playerUrl = (
      block.match(/url\s*:\s*['"]([^'"]+)['"]/i)?.[1] || ""
    ).trim();
    if (!playerUrl || !/^https?:\/\//i.test(playerUrl)) {
      continue;
    }

    const baseId = extractPlayerId(playerUrl, index);
    let id = baseId;
    let suffix = 2;
    while (seenIds.has(id)) {
      id = `${baseId}-${suffix++}`;
    }
    seenIds.add(id);

    const rawInfo = block.match(/info\s*:\s*['"]([^'"]+)['"]/i)?.[1] || "";
    const name = decodeHtml(rawInfo) || `CCTV Bina Marga ${id}`;
    const lat = parseCoordinate(
      block.match(/lat\s*:\s*([-0-9.]+)/i)?.[1],
      -11,
      6
    );
    const lng = parseCoordinate(
      block.match(/lng\s*:\s*([-0-9.]+)/i)?.[1],
      94,
      142
    );

    cameras.push({
      id,
      region: BINAMARGA_REGION_CODE,
      name,
      lat: lat !== null && lng !== null ? lat : null,
      lng: lat !== null && lng !== null ? lng : null,
      streamUrl: playerUrl,
      sourcePageUrl: BINAMARGA_SOURCE_PAGE_URL,
      agency:
        category === "kemenhub"
          ? "Kemenhub MitraDarat (via Bina Marga)"
          : "Ditjen Bina Marga Kementerian PU",
      raw: {
        category,
        playerUrl,
      },
    });
  }

  return cameras;
};

export const extractDirectHlsUrl = (html: string): string | null => {
  const match = html.match(
    /https?:\/\/[^"'\s<>]+\.m3u8(?:\?[^"'\s<>]*)?/i
  );
  return match?.[0]?.replace(/&amp;/gi, "&").trim() || null;
};

export const extractHubnetIframeUrl = (html: string): string | null => {
  const match = html.match(
    /<iframe[^>]*\bsrc=["'](https?:\/\/hubnet\.kemenhub\.go\.id\/[^"']+)["']/i
  );
  return match?.[1]?.replace(/&amp;/gi, "&").trim() || null;
};
