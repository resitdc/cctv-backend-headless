import { CctvCamera } from "@dataTypes/cctv.types";
import {
  BONDOWOSO_REGION_CODE,
  BONDOWOSO_SOURCE_PAGE_URL,
  BONDOWOSO_ZM_STREAM_BASE,
  BONDOWOSO_ZM_VIEWER_PASS,
  BONDOWOSO_ZM_VIEWER_USER,
} from "./bondowoso.constants";
import { BondowosoServiceItem } from "./bondowoso.types";

const cleanText = (value: unknown): string => {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const parseLatLongPair = (
  value: unknown
): { lat: number | null; lng: number | null } => {
  const raw = cleanText(value);
  if (!raw || !raw.includes(",")) return { lat: null, lng: null };
  const [latStr, lngStr] = raw.split(",").map((part) => part.trim());
  const lat = Number(latStr);
  const lng = Number(lngStr);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat === 0 ||
    lng === 0 ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return { lat: null, lng: null };
  }
  return { lat, lng };
};

const extractMonitorId = (linkUrl: string): string | null => {
  try {
    const parsed = new URL(linkUrl);
    const mid = parsed.searchParams.get("mid")?.trim();
    if (mid) return mid;
  } catch {
    // Fallback regex below
  }
  const match = linkUrl.match(/[?&]mid=(\d+)/i);
  return match?.[1] || null;
};

export const mapBondowosoCameras = (
  items: BondowosoServiceItem[]
): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    if (item.is_active === 0 || item.is_active === false) continue;
    const serviceName = cleanText(item.nama_layanan).toLowerCase();
    if (!serviceName.includes("cctv")) continue;

    const monitorId = extractMonitorId(cleanText(item.link_layanan));
    if (!monitorId) continue;

    const id = `mid-${monitorId}`;
    if (seenIds.has(id)) continue;
    seenIds.add(id);

    const { lat, lng } = parseLatLongPair(item.latlong);
    const name = cleanText(item.deskripsi) || `CCTV Bondowoso ${monitorId}`;
    const opd = cleanText(item.nama_opd);

    cameras.push({
      id,
      region: BONDOWOSO_REGION_CODE,
      name,
      lat,
      lng,
      // Build authenticated ZoneMinder URL dynamically at capture time so credentials stay out of cache.
      streamUrl: "",
      sourcePageUrl: BONDOWOSO_SOURCE_PAGE_URL,
      agency: opd
        ? `${opd.toUpperCase()} KAB. BONDOWOSO`
        : "DISHUB / DISKOMINFO KAB. BONDOWOSO",
      raw: {
        streamMode: "zoneminder-mjpeg",
        monitorId,
        upstreamId: item.id ?? null,
      },
    });
  }

  return cameras;
};

export const buildBondowosoSingleJpegUrl = (monitorId: string): string => {
  const url = new URL(BONDOWOSO_ZM_STREAM_BASE);
  url.searchParams.set("mode", "single");
  url.searchParams.set("scale", "100");
  url.searchParams.set("monitor", monitorId);
  url.searchParams.set("user", BONDOWOSO_ZM_VIEWER_USER);
  url.searchParams.set("pass", BONDOWOSO_ZM_VIEWER_PASS);
  url.searchParams.set("t", String(Date.now()));
  return url.toString();
};

export const buildBondowosoMjpegUrl = (monitorId: string): string => {
  const url = new URL(BONDOWOSO_ZM_STREAM_BASE);
  url.searchParams.set("mode", "jpeg");
  url.searchParams.set("scale", "100");
  url.searchParams.set("maxfps", "10");
  url.searchParams.set("monitor", monitorId);
  url.searchParams.set("user", BONDOWOSO_ZM_VIEWER_USER);
  url.searchParams.set("pass", BONDOWOSO_ZM_VIEWER_PASS);
  return url.toString();
};
