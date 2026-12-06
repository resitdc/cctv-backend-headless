import { CctvCamera } from "@dataTypes/cctv.types";
import {
  CIAMIS_REGION_CODE,
  CIAMIS_SOURCE_PAGE_URL,
} from "./ciamis.constants";
import { CiamisParsedCamera } from "./ciamis.types";

const decodeHtmlEntities = (value: string): string => {
  return value
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;/gi, "'")
    .replace(/&apos;/gi, "'")
    .replace(/&nbsp;/gi, " ");
};

const cleanText = (value: unknown): string => {
  return decodeHtmlEntities(String(value ?? ""))
    .replace(/<[^>]+>/g, " ")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const extractAttribute = (tag: string, attrName: string): string => {
  const regex = new RegExp(`${attrName}\\s*=\\s*"([^"]*)"`, "i");
  const match = tag.match(regex);
  return match ? decodeHtmlEntities(match[1]).trim() : "";
};

export const parseCiamisCamerasFromHtml = (html: string): CctvCamera[] => {
  const buttonRegex =
    /<button\b[^>]*class="[^"]*\bcctv-card\b[^"]*"[^>]*>[\s\S]*?<\/button>/gi;
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  let match: RegExpExecArray | null;
  while ((match = buttonRegex.exec(html)) !== null) {
    const block = match[0];
    const openTagMatch = block.match(/<button\b[^>]*>/i);
    if (!openTagMatch) continue;

    const openTag = openTagMatch[0];
    const streamId = extractAttribute(openTag, "data-stream-id");
    const streamUrl = extractAttribute(openTag, "data-video-url");
    if (!streamId || !streamUrl || !/^https?:\/\//i.test(streamUrl)) continue;
    if (seenIds.has(streamId)) continue;
    seenIds.add(streamId);

    const titleMatch = block.match(
      /<h[1-6]\b[^>]*class="[^"]*\bcctv-title\b[^"]*"[^>]*>([\s\S]*?)<\/h[1-6]>/i
    );
    const badgeMatch = block.match(
      /<span\b[^>]*class="[^"]*\bcctv-badge\b[^"]*"[^>]*>([\s\S]*?)<\/span>/i
    );

    const parsed: CiamisParsedCamera = {
      streamId,
      name: cleanText(titleMatch?.[1] || streamId),
      streamUrl,
      status: badgeMatch ? cleanText(badgeMatch[1]) : undefined,
    };

    cameras.push({
      id: parsed.streamId,
      region: CIAMIS_REGION_CODE,
      name: parsed.name,
      lat: null,
      lng: null,
      streamUrl: parsed.streamUrl,
      sourcePageUrl: CIAMIS_SOURCE_PAGE_URL,
      agency: "ATCS DISHUB KAB. CIAMIS",
      raw: parsed.status ? { status: parsed.status } : undefined,
    });
  }

  return cameras;
};
