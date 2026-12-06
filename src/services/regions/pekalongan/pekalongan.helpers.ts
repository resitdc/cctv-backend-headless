import { CctvCamera } from "@dataTypes/cctv.types";
import {
  PEKALONGAN_REGION_CODE,
  PEKALONGAN_SOURCE_PAGE_URL,
  PEKALONGAN_STREAM_BASE_URL,
} from "./pekalongan.constants";
import { PekalonganStreamConfig } from "./pekalongan.types";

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

const isPublicChannel = (value: unknown): boolean => {
  return value === 1 || value === true || value === "1" || value === "true";
};

export const mapPekalonganCameras = (
  streams: Record<string, PekalonganStreamConfig>
): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const [uuid, stream] of Object.entries(streams)) {
    const cleanUuid = cleanText(uuid);
    if (!cleanUuid || !stream?.channels) continue;

    const category = cleanText(stream.category).toUpperCase();
    const streamName = cleanText(stream.name);
    const fallbackLat = parseCoordinate(stream.latitude, -90, 90);
    const fallbackLng = parseCoordinate(stream.longitude, -180, 180);

    for (const [chKey, channel] of Object.entries(stream.channels)) {
      if (!channel || !isPublicChannel(channel.public)) continue;

      const lat = parseCoordinate(channel.latitude, -90, 90) ?? fallbackLat;
      const lng = parseCoordinate(channel.longitude, -180, 180) ?? fallbackLng;
      // Exclude unconfigured placeholder entries lacking valid coordinates.
      if (lat === null || lng === null) continue;

      const ch = cleanText(chKey);
      const id = `${cleanUuid}_${ch}`;
      if (!ch || seenIds.has(id)) continue;
      seenIds.add(id);

      const channelName = cleanText(channel.name) || streamName || id;

      // Intentionally ignore upstream channel.url (contains private RTSP credentials/LAN IPs).
      cameras.push({
        id,
        region: PEKALONGAN_REGION_CODE,
        name: channelName,
        lat,
        lng,
        streamUrl: `${PEKALONGAN_STREAM_BASE_URL}/${encodeURIComponent(cleanUuid)}/channel/${encodeURIComponent(ch)}/hls/live/index.m3u8`,
        sourcePageUrl: PEKALONGAN_SOURCE_PAGE_URL,
        agency: category
          ? `PEMKOT PEKALONGAN - ${category}`
          : "PEMKOT PEKALONGAN",
        raw: {
          streamMode: "on-demand-hls",
          ...(category ? { category } : {}),
          ...(streamName ? { groupName: streamName } : {}),
        },
      });
    }
  }

  return cameras;
};
