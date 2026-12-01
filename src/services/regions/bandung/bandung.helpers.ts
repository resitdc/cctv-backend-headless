import { CctvCamera } from "@dataTypes/cctv.types";
import {
  BANDUNG_REGION_CODE,
  BANDUNG_SOURCE_PAGE_URL,
} from "./bandung.constants";
import { PelindungBandungCctvItem } from "./bandung.types";

export const cleanText = (value: unknown): string => {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .trim();
};

export const parseCoordinate = (value: unknown): number | null => {
  const cleaned = cleanText(value);
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
};

/**
 * Normalizes malformed stream URLs returned by Pelindung Bandung API
 * (e.g. `https:/pelindung...` missing second slash or spaces inside filenames).
 */
export const normalizeBandungStreamUrl = (rawUrl: unknown): string => {
  const trimmed = cleanText(rawUrl);
  if (!trimmed) return "";

  const fixedProtocol = trimmed.replace(/^(https?:)\/+([^/])/i, "$1//$2");
  return fixedProtocol.replace(/ /g, "%20");
};

export const mapBandungCamera = (
  item: PelindungBandungCctvItem
): CctvCamera => {
  const normalizedStreamUrl = normalizeBandungStreamUrl(item.stream_cctv);
  const agency = cleanText(item.dinas);

  return {
    id: cleanText(item.id),
    region: BANDUNG_REGION_CODE,
    name: cleanText(item.cctv_name),
    lat: parseCoordinate(item.lat),
    lng: parseCoordinate(item.lng),
    streamUrl: normalizedStreamUrl,
    sourcePageUrl: BANDUNG_SOURCE_PAGE_URL,
    agency: agency || undefined,
    raw: {
      dinas: agency,
      originalStreamCctv: item.stream_cctv,
    },
  };
};
