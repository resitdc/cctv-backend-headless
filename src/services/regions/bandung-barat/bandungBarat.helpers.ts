import { CctvCamera } from "@dataTypes/cctv.types";
import {
  BANDUNG_BARAT_REGION_CODE,
  BANDUNG_BARAT_SOURCE_PAGE_URL,
} from "./bandungBarat.constants";
import { AtcsBandungBaratItem } from "./bandungBarat.types";

const cleanText = (value: unknown): string => {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const sanitizeAlias = (value: unknown): string | undefined => {
  const cleaned = cleanText(value);
  if (!cleaned || /[<>]/.test(cleaned)) {
    return undefined;
  }
  return cleaned;
};

export const parseKoordinat = (
  koordinat: unknown
): { lat: number | null; lng: number | null } => {
  const cleaned = cleanText(koordinat);
  if (!cleaned) return { lat: null, lng: null };

  const parts = cleaned.split(",").map((part) => Number(part.trim()));
  if (
    parts.length >= 2 &&
    Number.isFinite(parts[0]) &&
    Number.isFinite(parts[1])
  ) {
    return { lat: parts[0], lng: parts[1] };
  }

  return { lat: null, lng: null };
};

/**
 * Converts a Dishub KBB UrbanAccess player URL
 * (e.g. `https://atcs-dishubkbb.urbanaccess.net/<id>.html`)
 * into its live memfs HLS stream URL (`https://atcs-dishubkbb.urbanaccess.net/memfs/<id>.m3u8`).
 */
export const linkToMemfsHlsUrl = (
  rawLink: unknown
): { id: string; streamUrl: string } => {
  const trimmed = cleanText(rawLink);
  if (!trimmed) return { id: "", streamUrl: "" };

  try {
    const parsed = new URL(trimmed);
    const filename = parsed.pathname.split("/").filter(Boolean).pop() || "";
    const cameraId = filename.replace(/\.html?$/i, "").replace(/[^a-zA-Z0-9._-]/g, "");

    if (!cameraId) {
      return { id: "", streamUrl: "" };
    }

    return {
      id: cameraId,
      streamUrl: `${parsed.origin}/memfs/${cameraId}.m3u8`,
    };
  } catch {
    return { id: "", streamUrl: "" };
  }
};

export const mapBandungBaratCamera = (
  item: AtcsBandungBaratItem,
  index: number
): CctvCamera => {
  const { id, streamUrl } = linkToMemfsHlsUrl(item.link);
  const { lat, lng } = parseKoordinat(item.koordinat);
  const safeAlias = sanitizeAlias(item.alias);

  return {
    id: id || `kbb-cam-${index + 1}`,
    region: BANDUNG_BARAT_REGION_CODE,
    name: cleanText(item.nama_cctv),
    lat,
    lng,
    streamUrl,
    sourcePageUrl: BANDUNG_BARAT_SOURCE_PAGE_URL,
    agency: "DISHUB KBB",
    raw: {
      ...(safeAlias ? { alias: safeAlias } : {}),
      originalLink: cleanText(item.link),
    },
  };
};
