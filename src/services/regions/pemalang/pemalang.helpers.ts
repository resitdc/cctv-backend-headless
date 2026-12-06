import { CctvCamera } from "@dataTypes/cctv.types";
import {
  PEMALANG_ORIGIN_URL,
  PEMALANG_REGION_CODE,
  PEMALANG_SOURCE_PAGE_URL,
} from "./pemalang.constants";

const cleanText = (value: unknown): string => {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

export const extractPemalangBundleUrl = (html: string): string | null => {
  const match =
    html.match(/<script[^>]*src=["'](\/assets\/index-[^"']+\.js)["']/i) ||
    html.match(/src=["'](\/assets\/[^"']+\.js)["']/i);
  if (!match?.[1]) return null;
  return new URL(match[1], PEMALANG_ORIGIN_URL).toString();
};

export const parsePemalangCamerasFromBundle = (
  bundleJs: string
): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  // Matches helper invocations like ke("cam-1","CAM-01","Alun-Alun Pemalang","https://stream.pemalangkab.go.id/...m3u8","Pusat Kota")
  const callRegex =
    /\(\s*["'](cam-\d+)["']\s*,\s*["']([^"']+)["']\s*,\s*["']([^"']+)["']\s*,\s*["'](https:\/\/stream\.pemalangkab\.go\.id\/[^"']+\.m3u8)["'](?:\s*,\s*["']([^"']*)["'])?\s*\)/gi;

  let match: RegExpExecArray | null;
  while ((match = callRegex.exec(bundleJs)) !== null) {
    const id = cleanText(match[1]).toLowerCase();
    const code = cleanText(match[2]);
    const name = cleanText(match[3]);
    const streamUrl = cleanText(match[4]);
    const zone = cleanText(match[5]);

    if (!id || !streamUrl || seenIds.has(id)) continue;
    seenIds.add(id);

    cameras.push({
      id,
      region: PEMALANG_REGION_CODE,
      name: name || code || id,
      lat: null,
      lng: null,
      streamUrl,
      sourcePageUrl: PEMALANG_SOURCE_PAGE_URL,
      agency: zone
        ? `DISKOMINFO KAB. PEMALANG - ${zone.toUpperCase()}`
        : "DISKOMINFO KAB. PEMALANG",
      raw: {
        code,
        ...(zone ? { zone } : {}),
      },
    });
  }

  return cameras;
};
