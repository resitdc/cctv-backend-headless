import { CctvCamera } from "@dataTypes/cctv.types";
import {
  WONOSOBO_REGION_CODE,
  WONOSOBO_SOURCE_PAGE_URL,
} from "./wonosobo.constants";
import { WonosoboCctvItem } from "./wonosobo.types";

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

export const extractTokenFromPlayerUrl = (playerUrl: string): string | null => {
  try {
    const parsed = new URL(playerUrl);
    const token = parsed.searchParams.get("token")?.trim();
    return token || null;
  } catch {
    return null;
  }
};

export const extractTokenExpiryMs = (token: string): number => {
  // Default conservative 10-minute TTL if payload cannot be decoded.
  const fallback = Date.now() + 10 * 60 * 1000;
  try {
    const payloadPart = token.split(".")[0];
    if (!payloadPart) return fallback;
    const normalized = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(
      normalized.length + ((4 - (normalized.length % 4)) % 4),
      "="
    );
    const decoded = JSON.parse(Buffer.from(padded, "base64").toString("utf8"));
    const expSec = Number(decoded?.exp);
    if (Number.isFinite(expSec) && expSec > 0) {
      // Refresh 60s before expiry.
      return Math.min(fallback, expSec * 1000 - 60_000);
    }
    return fallback;
  } catch {
    return fallback;
  }
};

export const extractRestreamerChannelId = (html: string): string | null => {
  const match = html.match(/channels\/([a-f0-9-]{8,})\/(?:config\.js|oembed)/i);
  return match?.[1]?.trim() || null;
};

export const appendWonosoboToken = (
  relativeOrAbsoluteUrl: string,
  baseUrl: string,
  token: string
): string => {
  const resolved = new URL(relativeOrAbsoluteUrl, baseUrl);
  if (!resolved.searchParams.get("token")) {
    resolved.searchParams.set("token", token);
  }
  return resolved.toString();
};

export const mapWonosoboCameras = (items: WonosoboCctvItem[]): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    if (item.is_active === false || item.is_active === 0) continue;

    const id = cleanText(item.id);
    const rawStreamUrl = cleanText(item.stream_url);
    if (!id || !rawStreamUrl || seenIds.has(id)) continue;
    seenIds.add(id);

    const rawName = cleanText(item.name);
    const location = cleanText(item.location);
    const displayName =
      location && rawName && location.toLowerCase() !== rawName.toLowerCase()
        ? `${location} - ${rawName}`
        : rawName || location || `CCTV ${id}`;

    const lat = parseCoordinate(item.latitude, -90, 90);
    const lng = parseCoordinate(item.longitude, -180, 180);

    cameras.push({
      id,
      region: WONOSOBO_REGION_CODE,
      name: displayName,
      lat,
      lng,
      // Keep ephemeral signed token out of persistent cache; resolved dynamically on capture.
      streamUrl: "",
      sourcePageUrl: WONOSOBO_SOURCE_PAGE_URL,
      agency: "DISKOMINFO KAB. WONOSOBO",
      raw: {
        streamMode: "tokenized-restreamer-hls",
        ...(location ? { location } : {}),
        ...(rawName ? { cameraName: rawName } : {}),
        ...(item.location_id !== undefined && item.location_id !== null
          ? { locationId: item.location_id }
          : {}),
      },
    });
  }

  return cameras;
};
