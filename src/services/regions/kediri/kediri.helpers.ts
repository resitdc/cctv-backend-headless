import { CctvCamera } from "@dataTypes/cctv.types";
import {
  KEDIRI_REGION_CODE,
  KEDIRI_SOURCE_PAGE_URL,
  KEDIRI_STREAM_BASE_URL,
} from "./kediri.constants";
import { KediriParsedCamera } from "./kediri.types";

const formatSlugName = (slug: string): string => {
  return slug
    .split(/[_-]+/)
    .filter(Boolean)
    .map((word) => {
      const lower = word.toLowerCase();
      if (lower === "a") return "A.";
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
};

export const parseKediriCamerasFromHtml = (html: string): CctvCamera[] => {
  const regex =
    /https?:\/\/pplterpadu\.kedirikota\.go\.id:8888\/([a-zA-Z0-9_-]+)\/?/gi;
  const cameras: CctvCamera[] = [];
  const seenSlugs = new Set<string>();

  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    const slug = match[1]?.trim();
    if (!slug || seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);

    const parsed: KediriParsedCamera = {
      slug,
      name: formatSlugName(slug),
      streamUrl: `${KEDIRI_STREAM_BASE_URL}/${encodeURIComponent(slug)}/index.m3u8`,
    };

    cameras.push({
      id: parsed.slug,
      region: KEDIRI_REGION_CODE,
      name: parsed.name,
      lat: null,
      lng: null,
      streamUrl: parsed.streamUrl,
      sourcePageUrl: KEDIRI_SOURCE_PAGE_URL,
      agency: "ATCS DISHUB KOTA KEDIRI",
    });
  }

  return cameras;
};
