import { CctvCamera } from "@dataTypes/cctv.types";
import {
  BBWS_SUM8_REGION_CODE,
  BBWS_SUM8_SOURCE_PAGE_URL,
} from "./bbwsSumatera8.constants";
import {
  BbwsSum8BalaiBucket,
  BbwsSum8NoteCamera,
  BbwsSum8StationItem,
} from "./bbwsSumatera8.types";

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

const parseNoteCameras = (note: unknown): BbwsSum8NoteCamera[] => {
  const raw = String(note ?? "").replace(/\r?\n/g, "").trim();
  if (!raw || (!raw.startsWith("[") && !raw.startsWith("{"))) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (item): item is BbwsSum8NoteCamera =>
          Boolean(item && typeof item === "object")
      );
    }
    if (parsed && typeof parsed === "object") {
      return [parsed as BbwsSum8NoteCamera];
    }
    return [];
  } catch {
    return [];
  }
};

export const extractBbwsSum8Stations = (
  payload: BbwsSum8BalaiBucket[] | BbwsSum8BalaiBucket | null | undefined
): BbwsSum8StationItem[] => {
  if (Array.isArray(payload)) {
    const stations: BbwsSum8StationItem[] = [];
    for (const bucket of payload) {
      if (bucket && Array.isArray(bucket.station_data)) {
        stations.push(...bucket.station_data);
      }
    }
    return stations;
  }
  if (payload && Array.isArray(payload.station_data)) {
    return payload.station_data;
  }
  return [];
};

export const mapBbwsSum8Cameras = (
  stations: BbwsSum8StationItem[]
): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const station of stations) {
    const noteCams = parseNoteCameras(station.note);
    if (noteCams.length === 0) continue;

    const stationId = cleanText(station.id);
    const stationName = cleanText(station.station_name);
    const location = cleanText(station.location);
    const river = cleanText(station.sungai);
    const lat = parseCoordinate(station.latitude, -11, 6);
    const lng = parseCoordinate(station.longitude, 94, 142);
    const hasCoords = lat !== null && lng !== null;

    noteCams.forEach((cam, idx) => {
      const rawM3u8 = cleanText(cam.m3u8Stream);
      if (!rawM3u8) return;

      let streamUrl: string;
      try {
        const parsed = new URL(rawM3u8);
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
          return;
        }
        streamUrl = parsed.toString();
      } catch {
        return;
      }

      const site = cleanText(cam.site)
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, "-")
        .replace(/^-+|-+$/g, "");
      const baseId = site || (stationId ? `station-${stationId}` : `cam-${idx + 1}`);
      let id = baseId;
      let suffix = 2;
      while (seenIds.has(id)) {
        id = `${baseId}-${suffix++}`;
      }
      seenIds.add(id);

      const parts = [stationName || id];
      if (location && !parts[0].toLowerCase().includes(location.toLowerCase())) {
        parts.push(location);
      }
      if (river && !parts.join(" ").toLowerCase().includes(river.toLowerCase())) {
        parts.push(river);
      }

      cameras.push({
        id,
        region: BBWS_SUM8_REGION_CODE,
        name: parts.join(" - "),
        lat: hasCoords ? lat : null,
        lng: hasCoords ? lng : null,
        streamUrl,
        sourcePageUrl: BBWS_SUM8_SOURCE_PAGE_URL,
        agency: "BBWS Sumatera VIII (Ditjen SDA PU)",
        raw: {
          ...(stationId ? { stationId } : {}),
          ...(site ? { site } : {}),
          ...(location ? { location } : {}),
          ...(river ? { river } : {}),
          ...(cleanText(cam.name) ? { cameraType: cleanText(cam.name) } : {}),
          ...(typeof station.provinsi === "number"
            ? { provinceCode: station.provinsi }
            : {}),
        },
      });
    });
  }

  return cameras;
};
