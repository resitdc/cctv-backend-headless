import { CctvCamera } from "@dataTypes/cctv.types";
import {
  BANGKALAN_DEAD_STREAM_HOSTS,
  BANGKALAN_REGION_CODE,
  BANGKALAN_SOURCE_PAGE_URL,
} from "./bangkalan.constants";

const cleanText = (value: unknown): string => {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const toSlug = (value: string): string => {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

const stripJsComments = (source: string): string => {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split(/\r?\n/)
    .filter((line) => !/^\s*\/\//.test(line))
    .join("\n");
};

const extractQuotedField = (block: string, fieldName: string): string => {
  const regex = new RegExp(
    `\\b${fieldName}\\s*:\\s*(?:'([^']*)'|"([^"]*)")`,
    "i"
  );
  const match = block.match(regex);
  return cleanText(match?.[1] ?? match?.[2] ?? "");
};

const toRestreamerM3u8 = (rawUrl: string): string | null => {
  try {
    const parsed = new URL(rawUrl);
    if (!/^https?:$/i.test(parsed.protocol)) return null;
    if (BANGKALAN_DEAD_STREAM_HOSTS.has(parsed.host.toLowerCase())) {
      return null;
    }

    if (/\.m3u8(\?.*)?$/i.test(parsed.pathname)) {
      return parsed.toString();
    }

    const uuidMatch = parsed.pathname.match(/\/([a-f0-9-]{8,})\.html$/i);
    if (uuidMatch?.[1]) {
      return `${parsed.protocol}//${parsed.host}/memfs/${uuidMatch[1]}.m3u8`;
    }
    return null;
  } catch {
    return null;
  }
};

export const parseBangkalanCamerasFromJs = (jsSource: string): CctvCamera[] => {
  const cleaned = stripJsComments(jsSource);
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  const objectRegex = /\{[^{}]*\}/g;
  let match: RegExpExecArray | null;

  while ((match = objectRegex.exec(cleaned)) !== null) {
    const block = match[0];
    const rawUrl = extractQuotedField(block, "url");
    if (!rawUrl) continue;

    const streamUrl = toRestreamerM3u8(rawUrl);
    if (!streamUrl) continue;

    const name = extractQuotedField(block, "name");
    const info = extractQuotedField(block, "info");

    let lat: number | null = null;
    let lng: number | null = null;
    const coordsMatch = block.match(
      /\bcoords\s*:\s*\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]/i
    );
    if (coordsMatch) {
      const parsedLat = Number(coordsMatch[1]);
      const parsedLng = Number(coordsMatch[2]);
      if (
        Number.isFinite(parsedLat) &&
        Number.isFinite(parsedLng) &&
        parsedLat !== 0 &&
        parsedLng !== 0 &&
        parsedLat >= -90 &&
        parsedLat <= 90 &&
        parsedLng >= -180 &&
        parsedLng <= 180
      ) {
        lat = parsedLat;
        lng = parsedLng;
      }
    }

    const baseId = toSlug(name) || `cam-${cameras.length + 1}`;
    let id = baseId;
    let suffix = 2;
    while (seenIds.has(id)) {
      id = `${baseId}-${suffix++}`;
    }
    seenIds.add(id);

    cameras.push({
      id,
      region: BANGKALAN_REGION_CODE,
      name: name || id,
      lat,
      lng,
      streamUrl,
      sourcePageUrl: BANGKALAN_SOURCE_PAGE_URL,
      agency: "DISKOMINFO KAB. BANGKALAN",
      raw: {
        ...(info ? { info } : {}),
        playerUrl: rawUrl,
      },
    });
  }

  return cameras;
};
