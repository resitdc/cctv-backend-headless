import { CctvCamera } from "@dataTypes/cctv.types";
import {
  TANGERANG_CCTV_ORIGIN_URL,
  TANGERANG_REGION_CODE,
  TANGERANG_SOURCE_PAGE_URL,
} from "./tangerang.constants";
import {
  TangerangPosdugaDetailResponse,
  TangerangPosdugaFeature,
} from "./tangerang.types";

const cleanText = (value: unknown): string => {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const parseCoordinate = (value: unknown): number | null => {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  const num = Number(cleanText(value));
  return Number.isFinite(num) ? num : null;
};

/**
 * Extracts go2rtc `src` parameter from `https://cctv.dpuprkotang.info/stream.html?src=...&embed=true`.
 */
export const extractGo2rtcStreamName = (embedUrl: unknown): string => {
  const cleaned = cleanText(embedUrl);
  if (!cleaned) return "";
  try {
    const parsed = new URL(cleaned);
    return cleanText(parsed.searchParams.get("src"));
  } catch {
    return "";
  }
};

export const buildTangerangStreamUrls = (
  streamName: string
): { streamUrl: string; frameUrl: string } => {
  const encoded = encodeURIComponent(streamName);
  return {
    streamUrl: `${TANGERANG_CCTV_ORIGIN_URL}/api/stream.mp4?src=${encoded}`,
    frameUrl: `${TANGERANG_CCTV_ORIGIN_URL}/api/frame.jpeg?src=${encoded}`,
  };
};

export const mapTangerangCamera = (
  feature: TangerangPosdugaFeature,
  detail?: TangerangPosdugaDetailResponse["data"]
): CctvCamera | null => {
  const id = cleanText(feature.data?.id);
  const lokasi = detail?.lokasi;
  const streamName = extractGo2rtcStreamName(lokasi?.cctv_hls);
  if (!id || !streamName) {
    return null;
  }

  const coords = feature.geometry?.coordinates;
  const lat =
    parseCoordinate(lokasi?.lat) ??
    (coords && coords.length >= 2 ? parseCoordinate(coords[1]) : null);
  const lng =
    parseCoordinate(lokasi?.long) ??
    (coords && coords.length >= 2 ? parseCoordinate(coords[0]) : null);

  const { streamUrl, frameUrl } = buildTangerangStreamUrls(streamName);
  const name = cleanText(lokasi?.nama || feature.data?.lokasi || streamName);
  const kelurahan = cleanText(lokasi?.kelurahan?.nama);

  return {
    id,
    region: TANGERANG_REGION_CODE,
    name,
    lat,
    lng,
    streamUrl,
    sourcePageUrl: TANGERANG_SOURCE_PAGE_URL,
    agency: "DPUPR KOTA TANGERANG (SIPANTAU)",
    raw: {
      streamName,
      frameUrl,
      ...(kelurahan ? { kelurahan } : {}),
      ...(feature.data?.status ? { waterStatus: cleanText(feature.data.status) } : {}),
      ...(feature.data?.tinggi_air
        ? { waterLevel: cleanText(feature.data.tinggi_air) }
        : {}),
    },
  };
};
