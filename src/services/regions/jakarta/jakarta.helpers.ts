import { CctvCamera } from "@dataTypes/cctv.types";
import {
  JAKARTA_REGION_CODE,
  JAKARTA_SOURCE_PAGE_URL,
} from "./jakarta.constants";
import { JakCctvApiResponse } from "./jakarta.types";

const decodeHtmlEntities = (value: string): string => {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

/**
 * Extracts total pages from `count` ("52 CCTV • Hal. 1/7") or `pagination` HTML buttons.
 */
export const parseJakartaTotalPages = (data: JakCctvApiResponse): number => {
  const countMatch = String(data.count || "").match(/\/\s*(\d+)/);
  if (countMatch) {
    const pages = Number(countMatch[1]);
    if (Number.isFinite(pages) && pages >= 1) {
      return pages;
    }
  }

  const pageMatches = [...String(data.pagination || "").matchAll(/data-page="(\d+)"/g)]
    .map((m) => Number(m[1]))
    .filter((n) => Number.isFinite(n) && n >= 1);

  return pageMatches.length > 0 ? Math.max(...pageMatches) : 1;
};

/**
 * Converts a JakCCTV embed URL (e.g. `.../embed.html` or `.../embed.html?proto=hls`)
 * directly into its playable HLS playlist URL (`.../index.fmp4.m3u8`).
 */
export const embedUrlToHlsUrl = (embedUrl: string): string => {
  const trimmed = decodeHtmlEntities(embedUrl);
  if (!trimmed) return "";

  try {
    const parsed = new URL(trimmed);
    const updatedPath = parsed.pathname.replace(/\/embed\.html$/i, "/index.fmp4.m3u8");
    return `${parsed.origin}${updatedPath}`;
  } catch {
    return trimmed
      .split("?")[0]
      .replace(/\/embed\.html$/i, "/index.fmp4.m3u8");
  }
};

const deriveJakartaCameraId = (streamUrl: string, fallbackIndex: number): string => {
  try {
    const parsed = new URL(streamUrl);
    const segments = parsed.pathname.split("/").filter(Boolean);
    // Expected path: /<camera-slug>/index.fmp4.m3u8
    const slug = segments.length >= 2 ? segments[segments.length - 2] : segments[0];
    const sanitized = (slug || "").replace(/[^a-zA-Z0-9._-]/g, "-");
    if (sanitized) return sanitized;
  } catch {
    // Fall through to deterministic fallback ID
  }
  return `jakarta-cam-${fallbackIndex + 1}`;
};

/**
 * Parses `<div class="card">...</div>` blocks returned by `jakcctv.jakarta.go.id/publik/data`.
 */
export const parseJakartaCardsHtml = (cardsHtml: string): CctvCamera[] => {
  if (!cardsHtml) return [];

  const cardBlocks = cardsHtml.split(/<div\s+class="card"\s*>/i).slice(1);
  const cameras: CctvCamera[] = [];

  cardBlocks.forEach((block, index) => {
    const iframeMatch = block.match(/<iframe[^>]+src="([^"]+)"/i);
    if (!iframeMatch) return;

    const embedUrl = decodeHtmlEntities(iframeMatch[1]);
    const streamUrl = embedUrlToHlsUrl(embedUrl);
    if (!streamUrl) return;

    const titleMatch = block.match(/<div\s+class="title">([\s\S]*?)<\/div>/i);
    const badgeMatch = block.match(/<span\s+class="badge">([\s\S]*?)<\/span>/i);

    const title = titleMatch ? decodeHtmlEntities(titleMatch[1]) : "";
    const badge = badgeMatch ? decodeHtmlEntities(badgeMatch[1]) : "";
    const name = badge && title ? `${title} (${badge})` : title || badge || `Jakarta CCTV ${index + 1}`;

    cameras.push({
      id: deriveJakartaCameraId(streamUrl, index),
      region: JAKARTA_REGION_CODE,
      name,
      lat: null,
      lng: null,
      streamUrl,
      sourcePageUrl: JAKARTA_SOURCE_PAGE_URL,
      agency: "JAKCCTV",
      raw: {
        title,
        badge,
        embedUrl,
      },
    });
  });

  return cameras;
};
