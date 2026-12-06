import { CctvCamera } from "@dataTypes/cctv.types";
import {
  SAMPANG_REGION_CODE,
  SAMPANG_SOURCE_PAGE_URL,
} from "./sampang.constants";
import { SampangGroupOption, SampangParsedCard } from "./sampang.types";

const cleanText = (value: unknown): string => {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const decodeHtml = (value: string): string => {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
};

const extractAttr = (tag: string, attrName: string): string => {
  const regex = new RegExp(`${attrName}=["']([^"']*)["']`, "i");
  const match = tag.match(regex);
  return match?.[1] ? cleanText(decodeHtml(match[1])) : "";
};

export const parseSampangGroupOptions = (
  html: string,
  category: string
): SampangGroupOption[] => {
  const selectMatch = html.match(
    /<select[^>]*name=["']group["'][^>]*>([\s\S]*?)<\/select>/i
  );
  if (!selectMatch?.[1]) return [];

  const options: SampangGroupOption[] = [];
  const optionRegex = /<option[^>]*value=["']([^"']+)["'][^>]*>([\s\S]*?)<\/option>/gi;
  let match: RegExpExecArray | null;

  while ((match = optionRegex.exec(selectMatch[1])) !== null) {
    const groupId = cleanText(match[1]);
    const groupName = cleanText(decodeHtml(match[2].replace(/<[^>]+>/g, "")));
    if (!groupId) continue;
    options.push({ category, groupId, groupName });
  }

  return options;
};

export const parseSampangCardsFromHtml = (
  html: string,
  group: SampangGroupOption
): SampangParsedCard[] => {
  const cards: SampangParsedCard[] = [];
  const cardRegex = /<div[^>]*class=["'][^"']*\bvideo-card\b[^"']*["'][^>]*>/gi;
  let match: RegExpExecArray | null;

  while ((match = cardRegex.exec(html)) !== null) {
    const tag = match[0];
    const uid = extractAttr(tag, "data-uid");
    const streamId = extractAttr(tag, "data-stream-id");
    const srcSingle = extractAttr(tag, "data-src-single");
    const srcGrid = extractAttr(tag, "data-src-grid");
    const name = extractAttr(tag, "data-name");

    if (!srcSingle && !srcGrid) continue;
    cards.push({
      uid,
      streamId,
      srcSingle,
      srcGrid,
      name,
      category: group.category,
      groupId: group.groupId,
      groupName: group.groupName,
    });
  }

  return cards;
};

export const mapSampangCameras = (cards: SampangParsedCard[]): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const card of cards) {
    const id = cleanText(card.streamId || card.uid).toLowerCase();
    const streamUrl = cleanText(card.srcSingle || card.srcGrid);
    if (!id || !streamUrl || !/^https?:\/\//i.test(streamUrl) || seenIds.has(id)) {
      continue;
    }
    seenIds.add(id);

    const displayName =
      card.groupName &&
      card.name &&
      !card.name.toLowerCase().includes(card.groupName.toLowerCase())
        ? `${card.groupName} - ${card.name}`
        : card.name || card.groupName || id;

    cameras.push({
      id,
      region: SAMPANG_REGION_CODE,
      name: displayName,
      lat: null,
      lng: null,
      streamUrl,
      sourcePageUrl: SAMPANG_SOURCE_PAGE_URL,
      agency: `DISKOMINFO KAB. SAMPANG - ${card.category.toUpperCase()}`,
      raw: {
        category: card.category,
        groupId: card.groupId,
        groupName: card.groupName,
        ...(card.srcGrid ? { gridStreamUrl: card.srcGrid } : {}),
      },
    });
  }

  return cameras;
};
