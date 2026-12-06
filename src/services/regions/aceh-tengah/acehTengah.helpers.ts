import { CctvCamera } from "@dataTypes/cctv.types";
import {
  ACEH_TENGAH_REGION_CODE,
  ACEH_TENGAH_SOURCE_PAGE_URL,
  ACEH_TENGAH_STREAM_BASE_URL,
} from "./acehTengah.constants";
import {
  AcehTengahInertiaPage,
  AcehTengahRawCameraItem,
} from "./acehTengah.types";

const cleanText = (value: unknown): string => {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const decodeHtmlEntities = (value: string): string => {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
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

export const extractAcehTengahItemsFromHtml = (
  html: string
): AcehTengahRawCameraItem[] => {
  const match = html.match(/data-page=(["'])([\s\S]*?)\1/i);
  if (!match?.[2]) {
    return [];
  }

  try {
    const decoded = decodeHtmlEntities(match[2]);
    const page = JSON.parse(decoded) as AcehTengahInertiaPage;
    return Array.isArray(page?.props?.cctvs) ? page.props.cctvs : [];
  } catch {
    return [];
  }
};

export const mapAcehTengahCameras = (
  items: AcehTengahRawCameraItem[]
): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    const slug = cleanText(item.slug);
    if (!slug || seenIds.has(slug)) continue;
    seenIds.add(slug);

    const lat = parseCoordinate(item.latitude, -11, 6);
    const lng = parseCoordinate(item.longitude, 94, 142);
    const hasCoords = lat !== null && lng !== null;

    const name = cleanText(item.name) || slug;
    const upstreamId = cleanText(item.id);
    const brand = cleanText(item.brand);
    const lastOnlineAt = cleanText(item.last_online_at);

    // Explicitly omit internal LAN ip_address from upstream payload.
    cameras.push({
      id: slug,
      region: ACEH_TENGAH_REGION_CODE,
      name,
      lat: hasCoords ? lat : null,
      lng: hasCoords ? lng : null,
      streamUrl: `${ACEH_TENGAH_STREAM_BASE_URL}?src=${encodeURIComponent(slug)}&video=h264`,
      sourcePageUrl: ACEH_TENGAH_SOURCE_PAGE_URL,
      agency: "Diskominfo Kabupaten Aceh Tengah (PEMATANG)",
      raw: {
        ...(upstreamId ? { upstreamId } : {}),
        slug,
        ...(typeof item.is_active === "boolean"
          ? { isActive: item.is_active }
          : {}),
        ...(brand ? { brand } : {}),
        ...(lastOnlineAt ? { lastOnlineAt } : {}),
      },
    });
  }

  return cameras;
};
