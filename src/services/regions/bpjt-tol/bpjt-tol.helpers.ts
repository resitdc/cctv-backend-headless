import { CctvCamera } from "@dataTypes/cctv.types";
import {
  BPJT_TOL_REGION_CODE,
  BPJT_TOL_SOURCE_PAGE_URL,
} from "./bpjt-tol.constants";
import { BpjtAllStreamsMap } from "./bpjt-tol.types";

const isValidPublicHlsUrl = (rawUrl: string): boolean => {
  if (!/^https?:\/\/.*\.m3u8(?:\?|$)/i.test(rawUrl)) {
    return false;
  }
  try {
    const parsed = new URL(rawUrl);
    if (parsed.username || parsed.password) return false;
    if (
      /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|127\.)/.test(parsed.hostname)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
};

const parseIndonesiaCoords = (
  rawLat: string | number | null | undefined,
  rawLon: string | number | null | undefined
): { lat: number | null; lng: number | null } => {
  const nLat = Number(String(rawLat ?? "").trim());
  const nLon = Number(String(rawLon ?? "").trim());
  if (!Number.isFinite(nLat) || !Number.isFinite(nLon) || nLat === 0 || nLon === 0) {
    return { lat: null, lng: null };
  }

  let lat = nLat;
  let lng = nLon;

  // Fix known swapped coordinates on corridors such as `kttp` (lat ~99.4, lon ~3.3)
  if (lat >= 94 && lat <= 142 && lng >= -11 && lng <= 6) {
    [lat, lng] = [lng, lat];
  }

  if (lat < -11 || lat > 6 || lng < 94 || lng > 142) {
    return { lat: null, lng: null };
  }

  return { lat, lng };
};

export const parseBpjtTolCamerasFromHtml = (html: string): CctvCamera[] => {
  const match = html.match(
    /(?:const|let|var)\s+allStreams\s*=\s*(\{[\s\S]*?\});/
  );
  if (!match?.[1]) {
    return [];
  }

  let streamsMap: BpjtAllStreamsMap;
  try {
    streamsMap = JSON.parse(match[1]) as BpjtAllStreamsMap;
  } catch {
    return [];
  }

  if (!streamsMap || typeof streamsMap !== "object") {
    return [];
  }

  const seenIds = new Set<string>();
  const cameras: CctvCamera[] = [];

  for (const [ruasKey, items] of Object.entries(streamsMap)) {
    if (!Array.isArray(items)) continue;
    const cleanRuasKey = ruasKey
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "");

    for (const item of items) {
      const candidateUrl = String(item?.streamhls || item?.stream || "").trim();
      if (!isValidPublicHlsUrl(candidateUrl)) {
        continue;
      }

      const rawId = String(item?.id ?? "").trim();
      const baseId = rawId
        ? `${cleanRuasKey || "tol"}-${rawId}`
        : `${cleanRuasKey || "tol"}-${cameras.length + 1}`;
      let id = baseId;
      let suffix = 2;
      while (seenIds.has(id)) {
        id = `${baseId}-${suffix++}`;
      }
      seenIds.add(id);

      const ruasName = String(item.nama_ruas ?? "").trim() || ruasKey;
      const segmentName = String(item.nama_segment ?? "").trim();
      const kmName = String(item.nama_km ?? "").trim();
      const detailPart = [segmentName, kmName]
        .filter(Boolean)
        .join(" ")
        .trim();
      const displayName =
        detailPart &&
        !detailPart.toLowerCase().includes(ruasName.toLowerCase())
          ? `${ruasName} - ${detailPart}`
          : detailPart || ruasName;

      const { lat, lng } = parseIndonesiaCoords(item.lat, item.lon);
      const bujt = String(item.bujt ?? "").trim().toUpperCase();

      cameras.push({
        id,
        region: BPJT_TOL_REGION_CODE,
        name: displayName,
        lat,
        lng,
        streamUrl: candidateUrl,
        sourcePageUrl: BPJT_TOL_SOURCE_PAGE_URL,
        agency: bujt ? `BPJT (${bujt})` : "BPJT Kementerian PU",
        raw: {
          ruasId: item.id_ruas || ruasKey,
          ruasName,
          segment: segmentName || null,
          km: kmName || null,
          bujt: bujt || null,
          status: item.status || null,
        },
      });
    }
  }

  return cameras;
};
