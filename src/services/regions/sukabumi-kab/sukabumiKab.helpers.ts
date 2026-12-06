import { CctvCamera } from "@dataTypes/cctv.types";
import {
  SUKABUMI_KAB_ORIGIN_URL,
  SUKABUMI_KAB_REGION_CODE,
  SUKABUMI_KAB_SOURCE_PAGE_URL,
} from "./sukabumiKab.constants";
import { SukabumiKabCctvItem } from "./sukabumiKab.types";

const cleanText = (value: unknown): string => {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const slugFromStreamPath = (streamPath: string, fallbackIndex: number): string => {
  const match = streamPath.match(/\/hls\/([^/]+)\//i);
  if (match && match[1]) {
    return match[1].replace(/[^a-zA-Z0-9._-]/g, "-").toLowerCase();
  }
  return `sukabumi-${fallbackIndex}`;
};

/**
 * Safely parses `const cams = [...]` and `var data = [{lat,lng,i,n}, ...]`
 * from `https://cctv-dishub.sukabumikab.go.id/`.
 */
export const extractSukabumiKabCamerasFromHtml = (
  html: string
): SukabumiKabCctvItem[] => {
  const camsMatch = html.match(/const\s+cams\s*=\s*(\[[\s\S]*?\])\s*;/);
  const dataMatch = html.match(/var\s+data\s*=\s*(\[[\s\S]*?\])\s*;/);
  if (!camsMatch || !dataMatch) return [];

  const camPaths = [...camsMatch[1].matchAll(/['"]([^'"]+\.m3u8[^'"]*)['"]/g)].map(
    (m) => cleanText(m[1])
  );

  const objectBlocks = dataMatch[1].match(/\{[^{}]*\}/g) || [];
  const items: SukabumiKabCctvItem[] = [];

  for (const block of objectBlocks) {
    const latMatch = block.match(/\blat\s*:\s*([-\d.]+)/);
    const lngMatch = block.match(/\blng\s*:\s*([-\d.]+)/);
    const idxMatch = block.match(/\bi\s*:\s*(\d+)/);
    const nameMatch = block.match(/\bn\s*:\s*["']([^"']+)["']/);

    if (!idxMatch || !nameMatch) continue;

    const index = Number(idxMatch[1]);
    const streamPath = camPaths[index];
    if (!streamPath) continue;

    const lat = latMatch ? Number(latMatch[1]) : NaN;
    const lng = lngMatch ? Number(lngMatch[1]) : NaN;

    items.push({
      id: slugFromStreamPath(streamPath, index),
      name: cleanText(nameMatch[1]),
      lat: Number.isFinite(lat) ? lat : null,
      lng: Number.isFinite(lng) ? lng : null,
      streamPath,
    });
  }

  return items;
};

export const mapSukabumiKabCamera = (item: SukabumiKabCctvItem): CctvCamera => {
  const streamUrl = /^https?:\/\//i.test(item.streamPath)
    ? item.streamPath
    : `${SUKABUMI_KAB_ORIGIN_URL}${item.streamPath.startsWith("/") ? item.streamPath : `/${item.streamPath}`}`;

  return {
    id: item.id,
    region: SUKABUMI_KAB_REGION_CODE,
    name: item.name,
    lat: item.lat,
    lng: item.lng,
    streamUrl,
    sourcePageUrl: SUKABUMI_KAB_SOURCE_PAGE_URL,
    agency: "DISHUB KAB. SUKABUMI",
  };
};
