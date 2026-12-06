import { CctvCamera } from "@dataTypes/cctv.types";
import {
  BANYUMAS_REGION_CODE,
  BANYUMAS_SOURCE_PAGE_URL,
} from "./banyumas.constants";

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

const stripLineComments = (block: string): string => {
  return block
    .split(/\r?\n/)
    .filter((line) => !/^\s*\/\//.test(line))
    .join("\n");
};

const extractQuotedField = (block: string, fieldName: string): string => {
  const regex = new RegExp(
    `\\b${fieldName}\\s*:\\s*(?:"([^"]*)"|'([^']*)')`,
    "i"
  );
  const match = block.match(regex);
  return cleanText(match?.[1] ?? match?.[2] ?? "");
};

const extractNumberField = (
  block: string,
  fieldName: string,
  min: number,
  max: number
): number | null => {
  const regex = new RegExp(`\\b${fieldName}\\s*:\\s*(-?\\d+(?:\\.\\d+)?)`, "i");
  const match = block.match(regex);
  if (!match?.[1]) return null;
  const num = Number(match[1]);
  if (!Number.isFinite(num) || num === 0 || num < min || num > max) {
    return null;
  }
  return num;
};

const deriveIdFromUrl = (streamUrl: string, fallbackName: string): string => {
  try {
    const parsed = new URL(streamUrl);
    const parts = parsed.pathname.split("/").filter(Boolean);
    const slug = parts[0];
    if (slug && slug !== "index.m3u8") {
      return toSlug(slug);
    }
  } catch {
    // Fallback below
  }
  return toSlug(fallbackName);
};

export const parseBanyumasCamerasFromHtml = (html: string): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  const pushRegex = /lokasiCCTV\[[^\]]+\]\.push\(\s*\{([\s\S]*?)\}\s*\)/g;
  let match: RegExpExecArray | null;

  while ((match = pushRegex.exec(html)) !== null) {
    const block = stripLineComments(match[1]);
    const streamUrl = extractQuotedField(block, "url");
    if (!streamUrl || !/^https?:\/\//i.test(streamUrl)) continue;

    const name = extractQuotedField(block, "name");
    const desc = extractQuotedField(block, "desc");
    const lat = extractNumberField(block, "lat", -90, 90);
    const lng = extractNumberField(block, "lng", -180, 180);

    const baseId = deriveIdFromUrl(streamUrl, name) || `cam-${cameras.length + 1}`;
    let id = baseId;
    let suffix = 2;
    while (seenIds.has(id)) {
      id = `${baseId}-${suffix++}`;
    }
    seenIds.add(id);

    cameras.push({
      id,
      region: BANYUMAS_REGION_CODE,
      name: name || id,
      lat,
      lng,
      streamUrl,
      sourcePageUrl: BANYUMAS_SOURCE_PAGE_URL,
      agency: "DINHUB KAB. BANYUMAS (ATCS)",
      raw: {
        ...(desc ? { description: desc } : {}),
      },
    });
  }

  return cameras;
};
