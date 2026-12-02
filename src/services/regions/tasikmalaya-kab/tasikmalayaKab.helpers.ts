import { CctvCamera } from "@dataTypes/cctv.types";
import {
  TASIKMALAYA_KAB_ORIGIN_URL,
  TASIKMALAYA_KAB_REGION_CODE,
  TASIKMALAYA_KAB_SOURCE_PAGE_URL,
} from "./tasikmalayaKab.constants";
import { TasikmalayaKabCctvItem } from "./tasikmalayaKab.types";

const cleanText = (value: unknown): string => {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const parseCoordinate = (value: unknown): number | null => {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  const cleaned = cleanText(value);
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
};

/**
 * Extracts Inertia.js `props.cameras` from `<script data-page="app" type="application/json">`
 * (or fallback `data-page="..."` attribute) in `https://cctv.tasikmalayakab.go.id/`.
 */
export const extractTasikmalayaKabCamerasFromHtml = (
  html: string
): TasikmalayaKabCctvItem[] => {
  const scriptTagMatch = html.match(
    /<script[^>]*data-page=["']app["'][^>]*>([\s\S]*?)<\/script>/i
  );
  if (scriptTagMatch) {
    try {
      const pageData = JSON.parse(scriptTagMatch[1]);
      const cameras = pageData?.props?.cameras;
      if (Array.isArray(cameras)) {
        return cameras;
      }
    } catch {
      // Fall through to data-page attribute fallback
    }
  }

  const attrMatch = html.match(/<div[^>]+id=["']app["'][^>]+data-page=["']([^"']+)["']/i);
  if (attrMatch) {
    try {
      const decoded = attrMatch[1]
        .replace(/&quot;/g, '"')
        .replace(/&#039;/g, "'")
        .replace(/&amp;/g, "&");
      const pageData = JSON.parse(decoded);
      const cameras = pageData?.props?.cameras;
      if (Array.isArray(cameras)) {
        return cameras;
      }
    } catch {
      // Return empty below
    }
  }

  return [];
};

export const buildTasikmalayaKabHlsUrl = (mediamtxPath: unknown): string => {
  const cleanedPath = cleanText(mediamtxPath).replace(/^\/+|\/+$/g, "");
  if (!cleanedPath) return "";
  return `${TASIKMALAYA_KAB_ORIGIN_URL}/hls/${cleanedPath}/index.m3u8`;
};

export const mapTasikmalayaKabCamera = (
  item: TasikmalayaKabCctvItem
): CctvCamera => {
  const id = cleanText(item.uuid || item.slug || item.id);
  const streamUrl = buildTasikmalayaKabHlsUrl(item.mediamtx_path);
  const address = cleanText(item.address);
  const slug = cleanText(item.slug);

  return {
    id,
    region: TASIKMALAYA_KAB_REGION_CODE,
    name: cleanText(item.name),
    lat: parseCoordinate(item.latitude),
    lng: parseCoordinate(item.longitude),
    streamUrl,
    sourcePageUrl: TASIKMALAYA_KAB_SOURCE_PAGE_URL,
    agency: "DISHUB KAB. TASIKMALAYA",
    raw: {
      ...(slug ? { slug } : {}),
      ...(address ? { address } : {}),
      mediamtxPath: cleanText(item.mediamtx_path),
      ...(typeof item.is_online === "boolean"
        ? { isOnline: item.is_online }
        : {}),
    },
  };
};
