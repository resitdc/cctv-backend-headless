import vm from "vm";
import { CctvCamera } from "@dataTypes/cctv.types";
import {
  JAMBI_ORIGIN,
  JAMBI_REGION_CODE,
  JAMBI_SOURCE_PAGE_URL,
} from "./jambi.constants";
import { JambiRawStreamItem } from "./jambi.types";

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

const resolveStreamUrl = (rawUrl: unknown, id: string): string | null => {
  const cleaned = cleanText(rawUrl);
  const candidate =
    cleaned || `${JAMBI_ORIGIN}/stream/${encodeURIComponent(id)}/stream.m3u8`;
  try {
    const parsed = new URL(candidate, JAMBI_SOURCE_PAGE_URL);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
};

/**
 * Evaluates the official obfuscated catalog script (`streams.data.obs.js`) inside
 * a null-prototype V8 context with dynamic code generation disabled and a strict timeout.
 */
export const decodeJambiStreamsScript = (
  scriptSource: string
): JambiRawStreamItem[] => {
  if (!scriptSource || scriptSource.length > 512 * 1024) {
    return [];
  }

  const sandbox: Record<string, unknown> = Object.create(null);
  sandbox.window = sandbox;

  const context = vm.createContext(sandbox, {
    codeGeneration: { strings: false, wasm: false },
  });

  const evaluated = vm.runInContext(
    `${scriptSource}\n;(typeof streams !== "undefined" ? streams : (window && window.streams ? window.streams : null));`,
    context,
    { timeout: 500 }
  );

  if (!Array.isArray(evaluated)) {
    return [];
  }

  // Clone plain primitive fields out of the VM realm into the host realm.
  return evaluated
    .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === "object"))
    .map((entry) => ({
      id: entry.id != null ? String(entry.id) : null,
      name: entry.name != null ? String(entry.name) : null,
      order: entry.order != null ? String(entry.order) : null,
      url: entry.url != null ? String(entry.url) : null,
      thumbnail: entry.thumbnail != null ? String(entry.thumbnail) : null,
      groupId: entry.groupId != null ? String(entry.groupId) : null,
      groupName: entry.groupName != null ? String(entry.groupName) : null,
      isPTZ:
        typeof entry.isPTZ === "boolean"
          ? entry.isPTZ
          : entry.isPTZ != null
            ? String(entry.isPTZ)
            : null,
      lat: entry.lat != null ? String(entry.lat) : null,
      lng: entry.lng != null ? String(entry.lng) : null,
      status: entry.status != null ? String(entry.status) : null,
    }));
};

export const mapJambiCameras = (items: JambiRawStreamItem[]): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    const id = cleanText(item.id);
    if (!id || seenIds.has(id)) continue;

    const streamUrl = resolveStreamUrl(item.url, id);
    if (!streamUrl) continue;

    seenIds.add(id);

    const lat = parseCoordinate(item.lat, -11, 6);
    const lng = parseCoordinate(item.lng, 94, 142);
    const hasCoords = lat !== null && lng !== null;

    const name = cleanText(item.name) || `CCTV Kota Jambi ${id}`;
    const groupName = cleanText(item.groupName);
    const status = cleanText(item.status);
    const isPtz =
      item.isPTZ === true ||
      String(item.isPTZ ?? "").toLowerCase() === "true";

    cameras.push({
      id,
      region: JAMBI_REGION_CODE,
      name,
      lat: hasCoords ? lat : null,
      lng: hasCoords ? lng : null,
      streamUrl,
      sourcePageUrl: JAMBI_SOURCE_PAGE_URL,
      agency: "Diskominfo Kota Jambi",
      raw: {
        ...(groupName ? { groupName } : {}),
        isPTZ: isPtz,
        ...(status ? { status } : {}),
      },
    });
  }

  return cameras;
};
