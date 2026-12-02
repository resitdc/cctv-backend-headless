import { CctvCamera } from "@dataTypes/cctv.types";
import {
  SUMEDANG_ORIGIN_URL,
  SUMEDANG_REGION_CODE,
  SUMEDANG_SOURCE_PAGE_URL,
} from "./sumedang.constants";
import { SumedangCameraItem } from "./sumedang.types";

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

export const toAbsoluteSumedangUrl = (urlOrPath: unknown): string => {
  const cleaned = cleanText(urlOrPath);
  if (!cleaned) return "";
  if (/^https?:\/\//i.test(cleaned)) {
    return cleaned;
  }
  const normalizedPath = cleaned.startsWith("/") ? cleaned : `/${cleaned}`;
  return `${SUMEDANG_ORIGIN_URL}${normalizedPath}`;
};

export const extractCookieHeader = (
  setCookie: string[] | string | undefined
): string => {
  if (!setCookie) return "";
  const items = Array.isArray(setCookie) ? setCookie : [setCookie];
  return items
    .map((entry) => entry.split(";")[0]?.trim())
    .filter(Boolean)
    .join("; ");
};

export const mapSumedangCamera = (item: SumedangCameraItem): CctvCamera => {
  const locationName = cleanText(item.location_name);
  const locationSlug = cleanText(item.location_slug);
  const cameraStatus = cleanText(item.camera_status);

  return {
    id: cleanText(item.slug),
    region: SUMEDANG_REGION_CODE,
    name: cleanText(item.name),
    lat: parseCoordinate(item.latitude),
    lng: parseCoordinate(item.longitude),
    streamUrl: "",
    sourcePageUrl: SUMEDANG_SOURCE_PAGE_URL,
    agency: "ATCS KAB. SUMEDANG",
    raw: {
      ...(locationName ? { locationName } : {}),
      ...(locationSlug ? { locationSlug } : {}),
      ...(cameraStatus ? { cameraStatus } : {}),
      ...(item.status_checked_at
        ? { statusCheckedAt: item.status_checked_at }
        : {}),
    },
  };
};
