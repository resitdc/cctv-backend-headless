import { CctvCamera } from "@dataTypes/cctv.types";
import {
  SURAKARTA_REGION_CODE,
  SURAKARTA_SOURCE_PAGE_URL,
} from "./surakarta.constants";
import { SurakartaParsedCamera } from "./surakarta.types";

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
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const extractAttribute = (tag: string, attrName: string): string => {
  const regex = new RegExp(`${attrName}\\s*=\\s*"([^"]*)"`, "i");
  const match = tag.match(regex);
  return match ? cleanText(match[1]) : "";
};

export const parseSurakartaCamerasFromHtml = (html: string): CctvCamera[] => {
  const tagRegex = /<div\b[^>]*class="[^"]*\bcctv-thumb\b[^"]*"[^>]*>/gi;
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  let match: RegExpExecArray | null;
  while ((match = tagRegex.exec(html)) !== null) {
    const tag = match[0];
    const id = extractAttribute(tag, "data-id");
    const name = extractAttribute(tag, "data-name");
    const streamUrl = extractAttribute(tag, "data-stream-url");

    if (!id || !streamUrl || !/^https?:\/\//i.test(streamUrl)) continue;
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    const parsed: SurakartaParsedCamera = {
      id,
      name: name || id,
      streamUrl,
    };

    cameras.push({
      id: parsed.id,
      region: SURAKARTA_REGION_CODE,
      name: parsed.name,
      lat: null,
      lng: null,
      streamUrl: parsed.streamUrl,
      sourcePageUrl: SURAKARTA_SOURCE_PAGE_URL,
      agency: "ATCS DISHUB KOTA SURAKARTA",
      raw: {
        streamProtocol: "http-flv",
      },
    });
  }

  return cameras;
};
