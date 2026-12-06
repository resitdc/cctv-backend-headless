import { CctvCamera } from "@dataTypes/cctv.types";
import {
  DENPASAR_REGION_CODE,
  DENPASAR_SOURCE_PAGE_URL,
  DENPASAR_STREAM_BASE_URL,
} from "./denpasar.constants";
import { DenpasarLocationItem } from "./denpasar.types";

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

const buildDenpasarHlsUrl = (
  proxyCamName: string,
  rawProxyHls: string
): string | null => {
  if (proxyCamName) {
    return `${DENPASAR_STREAM_BASE_URL}/${encodeURIComponent(proxyCamName)}/index.m3u8`;
  }
  const trimmed = rawProxyHls.trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) return null;
  if (/\.m3u8(\?.*)?$/i.test(trimmed)) return trimmed;
  return `${trimmed.replace(/\/+$/, "")}/index.m3u8`;
};

export const mapDenpasarCameras = (
  locations: DenpasarLocationItem[]
): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const loc of locations) {
    if (loc.is_active === false || loc.is_active === 0) continue;

    const lat = parseCoordinate(loc.lat_lokasi, -90, 90);
    const lng = parseCoordinate(loc.lon_lokasi, -180, 180);
    const locationName = cleanText(loc.nama_lokasi);
    const locationDesc = cleanText(loc.ket_lokasi);
    const devices = Array.isArray(loc.tb_device_lokasi)
      ? loc.tb_device_lokasi
      : [];

    for (const dev of devices) {
      if (dev.is_active === false || dev.is_active === 0) continue;

      const proxyCamName = cleanText(dev.name_proxy_cam);
      const streamUrl = buildDenpasarHlsUrl(
        proxyCamName,
        String(dev.url_proxy_hls ?? "")
      );
      if (!streamUrl) continue;

      const id =
        proxyCamName.toLowerCase() ||
        `${cleanText(loc.id_lokasi)}-${cameras.length + 1}`;
      if (!id || seenIds.has(id)) continue;
      seenIds.add(id);

      const devAlias = cleanText(dev.nama_alias);
      const devName = cleanText(dev.nama);
      const name = devAlias || devName || locationName || proxyCamName;

      cameras.push({
        id,
        region: DENPASAR_REGION_CODE,
        name,
        lat,
        lng,
        streamUrl,
        sourcePageUrl: DENPASAR_SOURCE_PAGE_URL,
        agency: "DISHUB KOTA DENPASAR (ATCS)",
        raw: {
          locationId: loc.id_lokasi ?? null,
          proxyCamName,
          ...(locationName ? { locationName } : {}),
          ...(locationDesc ? { description: locationDesc } : {}),
        },
      });
    }
  }

  return cameras;
};
