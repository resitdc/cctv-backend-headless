import { CctvCamera } from "@dataTypes/cctv.types";
import {
  BUKITTINGGI_REGION_CODE,
  BUKITTINGGI_SOURCE_PAGE_URL,
} from "./bukittinggi.constants";
import { BukittinggiRawLocation } from "./bukittinggi.types";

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

const extractMonitorSlug = (streamUrl: string): string | null => {
  const match = streamUrl.match(/\/([^/]+)\/s\.m3u8(?:\?|$)/i);
  return match?.[1]?.trim().toLowerCase() || null;
};

export const mapBukittinggiCameras = (
  locations: BukittinggiRawLocation[]
): CctvCamera[] => {
  const seenIds = new Set<string>();
  const cameras: CctvCamera[] = [];

  for (const loc of locations) {
    const locId = String(loc?.id ?? "").trim();
    const locName =
      String(loc?.nama_lokasi ?? "").trim() || `Lokasi ${locId || "?"}`;
    const lat = parseCoordinate(loc?.latitude, -11, 6);
    const lng = parseCoordinate(loc?.longitude, 94, 142);
    const list = Array.isArray(loc?.listCamera) ? loc.listCamera : [];

    list.forEach((cam, idx) => {
      const streamUrl = String(cam?.stream_url ?? "").trim();
      if (!streamUrl || !/^https?:\/\//i.test(streamUrl)) {
        return;
      }

      const baseSlug =
        extractMonitorSlug(streamUrl) || `loc${locId || "x"}-cam${idx + 1}`;
      let id = baseSlug;
      let suffix = 2;
      while (seenIds.has(id)) {
        id = `${baseSlug}-${suffix++}`;
      }
      seenIds.add(id);

      const camLabel = String(cam?.nama_kamera ?? "").trim();
      const name = camLabel ? `${locName} ${camLabel}` : locName;

      cameras.push({
        id,
        region: BUKITTINGGI_REGION_CODE,
        name,
        lat: lat !== null && lng !== null ? lat : null,
        lng: lat !== null && lng !== null ? lng : null,
        streamUrl,
        sourcePageUrl: BUKITTINGGI_SOURCE_PAGE_URL,
        agency: "Diskominfo Kota Bukittinggi",
        raw: {
          locationId: loc.id,
          locationName: locName,
          cameraLabel: camLabel || null,
          snapshotUrl: cam.snapshot_url || null,
        },
      });
    });
  }

  return cameras;
};
