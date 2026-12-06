import { CctvCamera } from "@dataTypes/cctv.types";
import {
  TULUNGAGUNG_ORIGIN,
  TULUNGAGUNG_REGION_CODE,
} from "./tulungagung.constants";

export const parseTulungagungCamerasFromSitemap = (
  xml: string
): CctvCamera[] => {
  const locRegex = /<loc>\s*([^<\s]+)\s*<\/loc>/gi;
  const seenIds = new Set<string>();
  const cameras: CctvCamera[] = [];
  let match: RegExpExecArray | null;

  while ((match = locRegex.exec(xml)) !== null) {
    const pageUrl = match[1].trim();
    let pathname = "";
    try {
      const parsed = new URL(pageUrl);
      pathname = parsed.pathname.replace(/^\/+|\/+$/g, "");
    } catch {
      continue;
    }

    if (!pathname || pathname.includes("/")) {
      continue;
    }

    // Format: "<Name-With-Hyphens>-<22-char-base62-hexid>"
    const idMatch = pathname.match(/^(.+)-([A-Za-z0-9]{16,32})$/);
    if (!idMatch) {
      continue;
    }

    const rawNameSlug = idMatch[1];
    const hexid = idMatch[2];
    if (seenIds.has(hexid)) {
      continue;
    }
    seenIds.add(hexid);

    const name = decodeURIComponent(rawNameSlug)
      .replace(/[-_]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    cameras.push({
      id: hexid,
      region: TULUNGAGUNG_REGION_CODE,
      name: name || `CCTV Tulungagung ${hexid}`,
      lat: null,
      lng: null,
      streamUrl: `${TULUNGAGUNG_ORIGIN}/api/stream.m3u8?src=${encodeURIComponent(hexid)}&mp4=flac&video=h264`,
      sourcePageUrl: pageUrl,
      agency: "Dishub Kabupaten Tulungagung",
      raw: {
        slug: pathname,
        snapshotUrl: `${TULUNGAGUNG_ORIGIN}/stream/${encodeURIComponent(hexid)}?w=720`,
      },
    });
  }

  return cameras;
};
