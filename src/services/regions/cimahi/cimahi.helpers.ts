import { CctvCamera } from "@dataTypes/cctv.types";
import {
  CIMAHI_API_ORIGIN_URL,
  CIMAHI_REGION_CODE,
  CIMAHI_SOURCE_PAGE_URL,
} from "./cimahi.constants";
import { CimahiChannelItem } from "./cimahi.types";

const cleanText = (value: unknown): string => {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const parseCoordinate = (value: unknown): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
};

export const mapCimahiCamera = (item: CimahiChannelItem): CctvCamera => {
  const id = String(item.channel);
  const name = cleanText(item.name || item.location || `Cimahi Channel ${id}`);
  const location = cleanText(item.location);

  return {
    id,
    region: CIMAHI_REGION_CODE,
    name,
    lat: parseCoordinate(item.latitude),
    lng: parseCoordinate(item.longitude),
    streamUrl: `${CIMAHI_API_ORIGIN_URL}/rtc/api/stream.mp4?src=${encodeURIComponent(id)}`,
    sourcePageUrl: CIMAHI_SOURCE_PAGE_URL,
    agency: "DISKOMINFO KOTA CIMAHI",
    raw: {
      channel: item.channel,
      hlsUrl: `${CIMAHI_API_ORIGIN_URL}/rtc/api/stream.m3u8?src=${encodeURIComponent(id)}`,
      ...(location ? { location } : {}),
      ...(typeof item.is_active === "number"
        ? { isActive: item.is_active === 1 }
        : {}),
    },
  };
};
