import { CctvCamera } from "@dataTypes/cctv.types";
import {
  BANTUL_REGION_CODE,
  BANTUL_SOURCE_PAGE_URL,
  BANTUL_STREAM_BASE_URL,
} from "./bantul.constants";
import { BantulCctvItem } from "./bantul.types";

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

export const mapBantulCameras = (items: BantulCctvItem[]): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    const publish = cleanText(item.publish_st).toLowerCase();
    const status = cleanText(item.status_st).toLowerCase();
    if (publish && publish !== "yes") continue;
    if (status && status !== "on") continue;

    const id = cleanText(item.id_cctv);
    const tag = cleanText(item.cctv_tag).replace(/\.m3u8$/i, "");
    if (!id || !tag || seenIds.has(id)) continue;
    seenIds.add(id);

    // Note: API link_url omits /memfs/ and returns 404; Restreamer serves live HLS under /memfs/<tag>.m3u8.
    const streamUrl = `${BANTUL_STREAM_BASE_URL}/${encodeURIComponent(tag)}.m3u8`;
    const lat = parseCoordinate(item.lat, -90, 90);
    const lng = parseCoordinate(item.long, -180, 180);
    const name = cleanText(item.tempat) || `CCTV ${id}`;
    const imgPath = cleanText(item.img_path);

    cameras.push({
      id,
      region: BANTUL_REGION_CODE,
      name,
      lat,
      lng,
      streamUrl,
      sourcePageUrl: BANTUL_SOURCE_PAGE_URL,
      agency: "DISKOMINFO KAB. BANTUL",
      raw: {
        cctvTag: tag,
        ...(imgPath ? { thumbnailUrl: imgPath } : {}),
      },
    });
  }

  return cameras;
};
