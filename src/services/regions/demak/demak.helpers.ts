import { CctvCamera } from "@dataTypes/cctv.types";
import {
  DEMAK_REGION_CODE,
  DEMAK_SOURCE_PAGE_URL,
} from "./demak.constants";
import { DemakMapConfig } from "./demak.types";

const cleanText = (value: unknown): string => {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const parseCoordinate = (
  value: unknown,
  min: number,
  max: number
): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(String(value).trim());
  if (!Number.isFinite(num) || num === 0 || num < min || num > max) {
    return null;
  }
  return num;
};

export const parseDemakCamerasFromHtml = (html: string): CctvCamera[] => {
  const match = html.match(
    /window\.pantauDemakMapConfig\s*=\s*(\{[\s\S]*?\});/
  );
  if (!match?.[1]) {
    return [];
  }

  const parsed = JSON.parse(match[1]) as DemakMapConfig;
  const items = Array.isArray(parsed.cameras) ? parsed.cameras : [];

  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    const playerType = cleanText(item.player_type).toLowerCase();
    const status = cleanText(item.status).toLowerCase();
    const streamUrl = cleanText(item.player_url);
    if (playerType !== "hls" || !streamUrl || !/^https?:\/\//i.test(streamUrl)) {
      continue;
    }
    if (status === "offline") {
      continue;
    }

    const id = cleanText(item.slug || item.id);
    if (!id || seenIds.has(id)) continue;
    seenIds.add(id);

    const lat = parseCoordinate(item.lat, -90, 90);
    const lng = parseCoordinate(item.lng, -180, 180);
    const name =
      cleanText(item.display_name || item.name || item.location_name) || id;
    const districtName = cleanText(item.district_name);
    const thumbnailUrl = cleanText(item.thumbnail_url);

    cameras.push({
      id,
      region: DEMAK_REGION_CODE,
      name,
      lat,
      lng,
      streamUrl,
      sourcePageUrl: DEMAK_SOURCE_PAGE_URL,
      agency: districtName
        ? `DINKOMINFO KAB. DEMAK - ${districtName.toUpperCase()}`
        : "DINKOMINFO KAB. DEMAK",
      raw: {
        upstreamId: item.id ?? null,
        status: status || "online",
        ...(districtName ? { district: districtName } : {}),
        ...(thumbnailUrl ? { thumbnailUrl } : {}),
      },
    });
  }

  return cameras;
};
