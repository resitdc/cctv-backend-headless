import { CctvCamera } from "@dataTypes/cctv.types";
import {
  PADANG_PANJANG_REGION_CODE,
  PADANG_PANJANG_SOURCE_PAGE_URL,
} from "./padang-panjang.constants";
import {
  PadangPanjangApiResponse,
  PadangPanjangLocation,
} from "./padang-panjang.types";

const decodeHtmlEntities = (value: string): string =>
  value
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;|&#x27;/gi, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();

const normalizeLocationKey = (value: string): string =>
  decodeHtmlEntities(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const parseCoordinate = (
  value: string | number | null | undefined,
  min: number,
  max: number
): number | null => {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  const num = Number(String(value).trim());
  if (!Number.isFinite(num) || num === 0 || num < min || num > max) {
    return null;
  }
  return num;
};

const extractStreamId = (streamUrl: string): string | null => {
  const match = streamUrl.match(/\/([^/]+)\/index\.m3u8(?:\?|$)/i);
  return match?.[1]?.trim().toLowerCase() || null;
};

export const mapPadangPanjangCameras = (
  payload: PadangPanjangApiResponse
): CctvCamera[] => {
  const locations = Array.isArray(payload?.data) ? payload.data : [];
  const locationMap = new Map<
    string,
    { id: number | string; name: string; lat: number | null; lng: number | null }
  >();

  for (const loc of locations as PadangPanjangLocation[]) {
    const locName = decodeHtmlEntities(String(loc?.lokasi_cctv ?? ""));
    if (!locName) continue;
    const lat = parseCoordinate(loc.latitude, -11, 6);
    const lng = parseCoordinate(loc.longitude, 94, 142);
    locationMap.set(normalizeLocationKey(locName), {
      id: loc.id,
      name: locName,
      lat: lat !== null && lng !== null ? lat : null,
      lng: lat !== null && lng !== null ? lng : null,
    });
  }

  const html = String(payload?.html ?? "");
  const cardRegex =
    /<video[^>]*\bdata-src="(https?:\/\/[^"]+\.m3u8[^"]*)"[^>]*>[\s\S]*?<h6[^>]*>([\s\S]*?)<\/h6>[\s\S]*?<p[^>]*>([\s\S]*?)<\/p>/gi;

  const seenIds = new Set<string>();
  const cameras: CctvCamera[] = [];
  let match: RegExpExecArray | null;
  let index = 0;

  while ((match = cardRegex.exec(html)) !== null) {
    index++;
    const streamUrl = decodeHtmlEntities(match[1]);
    const rawLocation = decodeHtmlEntities(match[2].replace(/<[^>]+>/g, ""));
    const rawCameraLabel = decodeHtmlEntities(match[3].replace(/<[^>]+>/g, ""));

    const baseId = extractStreamId(streamUrl) || `cam${index}`;
    let id = baseId;
    let suffix = 2;
    while (seenIds.has(id)) {
      id = `${baseId}-${suffix++}`;
    }
    seenIds.add(id);

    const locInfo = locationMap.get(normalizeLocationKey(rawLocation));
    const displayName =
      rawLocation && rawCameraLabel
        ? `${rawLocation} - ${rawCameraLabel}`
        : rawLocation || rawCameraLabel || `CCTV Padang Panjang ${id}`;

    cameras.push({
      id,
      region: PADANG_PANJANG_REGION_CODE,
      name: displayName,
      lat: locInfo?.lat ?? null,
      lng: locInfo?.lng ?? null,
      streamUrl,
      sourcePageUrl: PADANG_PANJANG_SOURCE_PAGE_URL,
      agency: "Diskominfo Kota Padang Panjang",
      raw: {
        locationId: locInfo?.id ?? null,
        locationName: rawLocation || null,
        cameraLabel: rawCameraLabel || null,
      },
    });
  }

  return cameras;
};
