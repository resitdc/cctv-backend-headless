import { CctvCamera } from "@dataTypes/cctv.types";
import {
  METRO_REGION_CODE,
  METRO_SOURCE_PAGE_URL,
  METRO_STREAM_RESOLVER_BASE_URL,
} from "./metro.constants";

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

const unescapeJsQuote = (value: string): string =>
  value
    .replace(/\\'/g, "'")
    .replace(/\\"/g, '"')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/gi, "'")
    .replace(/&amp;/g, "&")
    .trim();

export const extractMetroCsrfToken = (html: string): string | null => {
  const headerMatch = html.match(
    /['"]X-CSRF-TOKEN['"]\s*:\s*['"]([^'"]+)['"]/i
  );
  if (headerMatch?.[1]) return headerMatch[1].trim();

  const metaMatch = html.match(
    /<meta[^>]*name=["']csrf-token["'][^>]*content=["']([^"']+)["']/i
  );
  return metaMatch?.[1]?.trim() || null;
};

export const parseMetroCamerasFromHtml = (html: string): CctvCamera[] => {
  const seenIds = new Set<string>();
  const cameras: CctvCamera[] = [];

  const addCamera = (
    id: string,
    rawName: string,
    latStr: string,
    lngStr: string,
    viewsStr?: string
  ) => {
    const cleanId = id.trim();
    if (!cleanId || seenIds.has(cleanId)) return;
    seenIds.add(cleanId);

    const name = unescapeJsQuote(rawName) || `CCTV Metro ${cleanId}`;
    const lat = parseCoordinate(latStr, -11, 6);
    const lng = parseCoordinate(lngStr, 94, 142);
    const views = viewsStr ? Number(viewsStr) : null;

    cameras.push({
      id: cleanId,
      region: METRO_REGION_CODE,
      name,
      lat: lat !== null && lng !== null ? lat : null,
      lng: lat !== null && lng !== null ? lng : null,
      streamUrl: `${METRO_STREAM_RESOLVER_BASE_URL}/${encodeURIComponent(cleanId)}`,
      sourcePageUrl: METRO_SOURCE_PAGE_URL,
      agency: "Diskominfo Kota Metro",
      raw: {
        views: Number.isFinite(views) ? views : null,
        onDemandResolverUrl: `${METRO_STREAM_RESOLVER_BASE_URL}/${encodeURIComponent(cleanId)}`,
      },
    });
  };

  // Primary markers: addCCTVMarker(index, lat, lng, 'nama', id, views)
  const markerRegex =
    /addCCTVMarker\(\s*\d+\s*,\s*([-0-9.]+)\s*,\s*([-0-9.]+)\s*,\s*['"]((?:\\'|\\"|[^'"])+)['"]\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/g;
  let match: RegExpExecArray | null;
  while ((match = markerRegex.exec(html)) !== null) {
    addCamera(match[4], match[3], match[1], match[2], match[5]);
  }

  // Sidebar entries (also includes multi-view mosaic `Semua CCTV` id=1):
  // focusOnMarker(index, id, 'nama', lat, lng, views)
  const focusRegex =
    /focusOnMarker\(\s*\d+\s*,\s*(\d+)\s*,\s*['"]((?:\\'|\\"|[^'"])+)['"]\s*,\s*([-0-9.]+)\s*,\s*([-0-9.]+)\s*,\s*(\d+)\s*\)/g;
  while ((match = focusRegex.exec(html)) !== null) {
    addCamera(match[1], match[2], match[3], match[4], match[5]);
  }

  return cameras;
};
