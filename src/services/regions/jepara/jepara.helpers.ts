import { CctvCamera } from "@dataTypes/cctv.types";
import {
  JEPARA_REGION_CODE,
  JEPARA_SOURCE_PAGE_URL,
} from "./jepara.constants";
import { JeparaParsedCamera } from "./jepara.types";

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

const slugify = (value: string): string => {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

const isSupportedJeparaHlsUrl = (url: string): boolean => {
  // Exclude dead legacy Shinobi (/hls/) and Restreamer (/memfs/) paths on :8084 that return HTML SPA pages.
  return /lifemedia\.id\/live\/|stream-cctv\.jepara\.go\.id:8084\/live\//i.test(
    url
  );
};

export const parseJeparaCamerasFromHtml = (html: string): CctvCamera[] => {
  const selectMatch = html.match(
    /<select\b[^>]*id="pilih-cctv"[^>]*>([\s\S]*?)<\/select>/i
  );
  if (!selectMatch) return [];

  const optionRegex =
    /<option\b[^>]*value="([^"]+)"[^>]*>([\s\S]*?)<\/option>/gi;
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();
  const seenUrls = new Set<string>();

  let match: RegExpExecArray | null;
  while ((match = optionRegex.exec(selectMatch[1])) !== null) {
    const streamUrl = cleanText(match[1]);
    const name = cleanText(match[2]);
    if (!streamUrl || !/^https?:\/\//i.test(streamUrl)) continue;
    if (!isSupportedJeparaHlsUrl(streamUrl)) continue;
    if (seenUrls.has(streamUrl)) continue;
    seenUrls.add(streamUrl);

    const baseId = slugify(name) || `cam-${cameras.length + 1}`;
    let id = baseId;
    let suffix = 2;
    while (seenIds.has(id)) {
      id = `${baseId}-${suffix++}`;
    }
    seenIds.add(id);

    const parsed: JeparaParsedCamera = {
      id,
      name: name || id,
      streamUrl,
    };

    cameras.push({
      id: parsed.id,
      region: JEPARA_REGION_CODE,
      name: parsed.name,
      lat: null,
      lng: null,
      streamUrl: parsed.streamUrl,
      sourcePageUrl: JEPARA_SOURCE_PAGE_URL,
      agency: "SAMUDRA DISKOMINFO KAB. JEPARA",
    });
  }

  return cameras;
};
