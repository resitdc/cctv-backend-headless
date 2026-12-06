import { CctvCamera } from "@dataTypes/cctv.types";
import {
  SUKOHARJO_DEFAULT_ZM_STREAM_BASE,
  SUKOHARJO_REGION_CODE,
  SUKOHARJO_SOURCE_PAGE_URL,
} from "./sukoharjo.constants";
import { SukoharjoEmbeddedData } from "./sukoharjo.types";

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

export const parseSukoharjoDataFromHtml = (
  html: string
): { cameras: CctvCamera[]; zmStreamBase: string } => {
  const match = html.match(
    /<script[^>]*id=["']data-cctv["'][^>]*>([\s\S]*?)<\/script>/i
  );
  if (!match?.[1]) {
    return { cameras: [], zmStreamBase: SUKOHARJO_DEFAULT_ZM_STREAM_BASE };
  }

  const parsed = JSON.parse(match[1]) as SukoharjoEmbeddedData;
  const zmStreamBase =
    cleanText(parsed.pemutar?.stream) || SUKOHARJO_DEFAULT_ZM_STREAM_BASE;
  const maxfps = Number(parsed.pemutar?.maxfps) || 5;
  const items = Array.isArray(parsed.titik) ? parsed.titik : [];

  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    const monitorId = cleanText(item.id);
    if (!monitorId) continue;

    const id = cleanText(item.slug) || monitorId;
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    const lat = parseCoordinate(item.lat, -90, 90);
    const lng = parseCoordinate(item.lng, -180, 180);

    cameras.push({
      id,
      region: SUKOHARJO_REGION_CODE,
      name: cleanText(item.nama) || id,
      lat,
      lng,
      // ZoneMinder JWT token is fetched dynamically on capture to keep cache token-free.
      streamUrl: "",
      sourcePageUrl: SUKOHARJO_SOURCE_PAGE_URL,
      agency: "DISHUB KAB. SUKOHARJO",
      raw: {
        streamMode: "zoneminder-jwt-mjpeg",
        monitorId,
        zmStreamBase,
        maxfps,
      },
    });
  }

  return { cameras, zmStreamBase };
};

export const buildSukoharjoSingleJpegUrl = (
  zmStreamBase: string,
  monitorId: string,
  token: string
): string => {
  const url = new URL(zmStreamBase);
  url.searchParams.set("mode", "single");
  url.searchParams.set("monitor", monitorId);
  url.searchParams.set("token", token);
  return url.toString();
};

export const buildSukoharjoMjpegUrl = (
  zmStreamBase: string,
  monitorId: string,
  token: string,
  maxfps = 5
): string => {
  const url = new URL(zmStreamBase);
  url.searchParams.set("mode", "jpeg");
  url.searchParams.set("monitor", monitorId);
  url.searchParams.set("scale", "100");
  url.searchParams.set("maxfps", String(maxfps));
  url.searchParams.set("buffer", "1000");
  url.searchParams.set("token", token);
  return url.toString();
};

export const extractJwtExpiryMs = (jwt: string): number => {
  const fallback = Date.now() + 45 * 60 * 1000;
  try {
    const payload = jwt.split(".")[1];
    if (!payload) return fallback;
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(
      normalized.length + ((4 - (normalized.length % 4)) % 4),
      "="
    );
    const decoded = JSON.parse(Buffer.from(padded, "base64").toString("utf8"));
    const expSec = Number(decoded?.exp);
    if (Number.isFinite(expSec) && expSec > 0) {
      return Math.min(Date.now() + 60 * 60 * 1000, expSec * 1000 - 120_000);
    }
    return fallback;
  } catch {
    return fallback;
  }
};
