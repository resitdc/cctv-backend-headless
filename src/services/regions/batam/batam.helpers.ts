import { BatamCardItem } from "./batam.types";

const decodeHtmlEntities = (value: string): string =>
  value
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;|&#x27;/gi, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

export const parseBatamCardsFromHtml = (html: string): BatamCardItem[] => {
  const regex =
    /href="(https?:\/\/matanya\.batam\.go\.id\/index\.php\/Streaming\/live\/(\d+))"[\s\S]*?<p[^>]*>([\s\S]*?)<\/p>/gi;

  const seenIds = new Set<string>();
  const items: BatamCardItem[] = [];
  let match: RegExpExecArray | null;

  while ((match = regex.exec(html)) !== null) {
    const detailUrl = match[1].trim();
    const id = match[2].trim();
    if (!id || seenIds.has(id)) continue;
    seenIds.add(id);

    const name =
      decodeHtmlEntities(match[3].replace(/<[^>]+>/g, "")) || `CCTV Batam ${id}`;

    items.push({ id, name, detailUrl });
  }

  return items;
};

export const extractBatamStreamUrlFromDetailHtml = (
  html: string
): string | null => {
  const match = html.match(
    /https?:\/\/matanya\.batam\.go\.id\/cctv\/[^"'\s<>]+\.m3u8(?:\?[^"'\s<>]*)?/i
  );
  return match?.[0]?.trim() || null;
};
