import { CctvCamera } from "@dataTypes/cctv.types";
import { BOGOR_ORIGIN_URL, BOGOR_REGION_CODE } from "./bogor.constants";
import { BogorDetailInfo, BogorListItem } from "./bogor.types";

const cleanText = (value: unknown): string => {
  return String(value ?? "")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

export const buildBogorDetailUrl = (cameraId: string): string => {
  return `${BOGOR_ORIGIN_URL}/cctv/${encodeURIComponent(cameraId)}/detail`;
};

/**
 * Parses all CCTV cards from `https://bsw.kotabogor.go.id/cctv` HTML.
 */
export const parseBogorListHtml = (html: string): BogorListItem[] => {
  const linkRegex =
    /<a[^>]+href="(https?:\/\/bsw\.kotabogor\.go\.id\/cctv\/(\d+)\/detail|\/cctv\/(\d+)\/detail)"[^>]*>([\s\S]*?)<\/a>/gi;

  const seen = new Map<string, BogorListItem>();
  for (const match of html.matchAll(linkRegex)) {
    const rawHref = match[1];
    const id = match[2] || match[3];
    const name = cleanText(match[4]);

    if (!id || !name || seen.has(id)) continue;

    const detailUrl = rawHref.startsWith("http")
      ? rawHref
      : `${BOGOR_ORIGIN_URL}${rawHref}`;

    seen.set(id, { id, name, detailUrl });
  }

  return Array.from(seen.values());
};

/**
 * Extracts the embedded HLS `.m3u8` URL and location heading from `/cctv/{id}/detail` HTML.
 */
export const parseBogorDetailHtml = (html: string): BogorDetailInfo => {
  const sourceTagMatch = html.match(
    /<source[^>]+src="(https?:\/\/[^"]+\.m3u8[^"]*)"/i
  );
  const hlsLoadMatch = html.match(
    /hls\.loadSource\(\s*['"](https?:\/\/[^'"]+\.m3u8[^'"]*)['"]\s*\)/i
  );
  const genericM3u8Match = html.match(/https?:\/\/[^\s"'<>]+\.m3u8(?:\?[^\s"'<>]*)?/i);

  const streamUrl =
    sourceTagMatch?.[1] || hlsLoadMatch?.[1] || genericM3u8Match?.[0] || "";

  const headingMatch = html.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
  const locationTitle = headingMatch ? cleanText(headingMatch[1]) : undefined;

  return {
    streamUrl: streamUrl.trim(),
    ...(locationTitle ? { locationTitle } : {}),
  };
};

export const mapBogorCamera = (item: BogorListItem): CctvCamera => {
  return {
    id: item.id,
    region: BOGOR_REGION_CODE,
    name: item.name,
    lat: null,
    lng: null,
    streamUrl: "",
    sourcePageUrl: item.detailUrl,
    agency: "DISKOMINFO KOTA BOGOR",
    raw: {
      detailUrl: item.detailUrl,
      detailResolved: false,
    },
  };
};
