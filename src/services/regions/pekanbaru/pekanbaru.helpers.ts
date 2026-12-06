import { CctvCamera } from "@dataTypes/cctv.types";
import {
  PEKANBARU_REGION_CODE,
  PEKANBARU_SOURCE_PAGE_URL,
} from "./pekanbaru.constants";
import { PekanbaruRawCamera } from "./pekanbaru.types";

const parseCoordinate = (
  value: number | string | null | undefined,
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

const isRealPekanbaruStreamUrl = (url: string): boolean => {
  try {
    const parsed = new URL(url);
    return (
      (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      parsed.hostname.endsWith(".pekanbaru.go.id")
    );
  } catch {
    return false;
  }
};

export const parsePekanbaruCamerasFromHtml = (html: string): CctvCamera[] => {
  const match = html.match(
    /(?:const|let|var)\s+initialCctvs\s*=\s*(\[[\s\S]*?\]);/
  );
  if (!match?.[1]) {
    return [];
  }

  let items: PekanbaruRawCamera[];
  try {
    items = JSON.parse(match[1]) as PekanbaruRawCamera[];
  } catch {
    return [];
  }

  if (!Array.isArray(items)) {
    return [];
  }

  const seenIds = new Set<string>();
  const cameras: CctvCamera[] = [];

  for (const item of items) {
    const id = String(item?.id ?? "").trim();
    const streamUrl = String(item?.ip_cctv ?? "").trim();
    if (!id || !isRealPekanbaruStreamUrl(streamUrl) || seenIds.has(id)) {
      continue;
    }
    seenIds.add(id);

    const name = String(item.name ?? "").trim() || `CCTV Pekanbaru ${id}`;
    const lat = parseCoordinate(item.latitude, -11, 6);
    const lng = parseCoordinate(item.longitude, 94, 142);

    cameras.push({
      id,
      region: PEKANBARU_REGION_CODE,
      name,
      lat: lat !== null && lng !== null ? lat : null,
      lng: lat !== null && lng !== null ? lng : null,
      streamUrl,
      sourcePageUrl: PEKANBARU_SOURCE_PAGE_URL,
      agency: "Diskominfotiksan Kota Pekanbaru",
      // Intentionally omit internal LAN `id_address` from upstream raw metadata.
      raw: {
        district: item.district || null,
        subdistrict: item.subdistrict || null,
        category: item.category || null,
        status: item.status ?? null,
        statusName: item.status_name || null,
        healthScore: item.health_score ?? null,
      },
    });
  }

  return cameras;
};
