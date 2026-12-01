import fs from "fs";
import path from "path";
import { ScreenshotFormat } from "@dataTypes/cctv.types";

export interface AppSettings {
  cache: {
    enabled: boolean;
    directory: string;
    defaultTtlDays: number;
    maxMemoryEntries: number;
    regionTtlDays: Record<string, number>;
  };
  capture: {
    ffmpegPath: string;
    timeoutMs: number;
    defaultScreenshotFormat: ScreenshotFormat;
    defaultClipDurationSeconds: number;
    maxClipDurationSeconds: number;
    hlsLiveStartIndexScreenshot: number;
    hlsLiveStartIndexClip: number;
  };
  upstream: {
    requestTimeoutMs: number;
  };
}

const DEFAULT_SETTINGS: AppSettings = {
  cache: {
    enabled: true,
    directory: "./cache",
    defaultTtlDays: 7,
    maxMemoryEntries: 100,
    regionTtlDays: {},
  },
  capture: {
    ffmpegPath: "ffmpeg",
    timeoutMs: 25000,
    defaultScreenshotFormat: "jpeg",
    defaultClipDurationSeconds: 4,
    maxClipDurationSeconds: 15,
    hlsLiveStartIndexScreenshot: -1,
    hlsLiveStartIndexClip: -2,
  },
  upstream: {
    requestTimeoutMs: 15000,
  },
};

const DAY_MS = 24 * 60 * 60 * 1000;

const toPositiveNumber = (value: unknown, fallback: number): number => {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? num : fallback;
};

const toPositiveInt = (value: unknown, fallback: number): number => {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? Math.floor(num) : fallback;
};

const toNegativeInt = (value: unknown, fallback: number): number => {
  const num = Number(value);
  return Number.isFinite(num) && num < 0 ? Math.trunc(num) : fallback;
};

const normalizeScreenshotFormat = (value: unknown): ScreenshotFormat => {
  if (value === "png" || value === "webp" || value === "jpeg") {
    return value;
  }
  return DEFAULT_SETTINGS.capture.defaultScreenshotFormat;
};

const settingsFilePath = path.resolve(
  process.cwd(),
  process.env.SETTINGS_PATH || "settings.json"
);

let cachedMtimeMs = -1;
let cachedSettings: AppSettings = DEFAULT_SETTINGS;

const parseSettingsFile = (raw: Partial<AppSettings>): AppSettings => {
  const rawRegionTtl = raw.cache?.regionTtlDays || {};
  const normalizedRegionTtl: Record<string, number> = {};

  for (const [region, days] of Object.entries(rawRegionTtl)) {
    const parsedDays = Number(days);
    if (Number.isFinite(parsedDays) && parsedDays > 0) {
      normalizedRegionTtl[region.toLowerCase()] = parsedDays;
    }
  }

  return {
    cache: {
      enabled:
        typeof raw.cache?.enabled === "boolean"
          ? raw.cache.enabled
          : DEFAULT_SETTINGS.cache.enabled,
      directory:
        typeof raw.cache?.directory === "string" && raw.cache.directory.trim()
          ? raw.cache.directory.trim()
          : DEFAULT_SETTINGS.cache.directory,
      defaultTtlDays: toPositiveNumber(
        raw.cache?.defaultTtlDays,
        DEFAULT_SETTINGS.cache.defaultTtlDays
      ),
      maxMemoryEntries: toPositiveInt(
        raw.cache?.maxMemoryEntries,
        DEFAULT_SETTINGS.cache.maxMemoryEntries
      ),
      regionTtlDays: normalizedRegionTtl,
    },
    capture: {
      ffmpegPath:
        process.env.FFMPEG_PATH ||
        (typeof raw.capture?.ffmpegPath === "string" &&
        raw.capture.ffmpegPath.trim()
          ? raw.capture.ffmpegPath.trim()
          : DEFAULT_SETTINGS.capture.ffmpegPath),
      timeoutMs: toPositiveInt(
        process.env.CAPTURE_TIMEOUT_MS ?? raw.capture?.timeoutMs,
        DEFAULT_SETTINGS.capture.timeoutMs
      ),
      defaultScreenshotFormat: normalizeScreenshotFormat(
        raw.capture?.defaultScreenshotFormat
      ),
      defaultClipDurationSeconds: toPositiveInt(
        process.env.DEFAULT_CLIP_DURATION_SECONDS ??
          raw.capture?.defaultClipDurationSeconds,
        DEFAULT_SETTINGS.capture.defaultClipDurationSeconds
      ),
      maxClipDurationSeconds: toPositiveInt(
        process.env.MAX_CLIP_DURATION_SECONDS ??
          raw.capture?.maxClipDurationSeconds,
        DEFAULT_SETTINGS.capture.maxClipDurationSeconds
      ),
      hlsLiveStartIndexScreenshot: toNegativeInt(
        raw.capture?.hlsLiveStartIndexScreenshot,
        DEFAULT_SETTINGS.capture.hlsLiveStartIndexScreenshot
      ),
      hlsLiveStartIndexClip: toNegativeInt(
        raw.capture?.hlsLiveStartIndexClip,
        DEFAULT_SETTINGS.capture.hlsLiveStartIndexClip
      ),
    },
    upstream: {
      requestTimeoutMs: toPositiveInt(
        raw.upstream?.requestTimeoutMs,
        DEFAULT_SETTINGS.upstream.requestTimeoutMs
      ),
    },
  };
};

/**
 * Loads `settings.json` and automatically refreshes if the file has been modified.
 */
export const getSettings = (): AppSettings => {
  try {
    const stat = fs.statSync(settingsFilePath);
    if (stat.mtimeMs !== cachedMtimeMs) {
      const content = fs.readFileSync(settingsFilePath, "utf8");
      const parsed = JSON.parse(content) as Partial<AppSettings>;
      cachedSettings = parseSettingsFile(parsed);
      cachedMtimeMs = stat.mtimeMs;
    }
  } catch {
    if (cachedMtimeMs === -1) {
      cachedSettings = parseSettingsFile({});
    }
  }

  return cachedSettings;
};

export const getCacheDirectory = (): string => {
  const dir = process.env.CACHE_DIR || getSettings().cache.directory;
  return path.resolve(process.cwd(), dir);
};

export const getRegionCacheTtlMs = (regionCode: string): number => {
  const envOverride = Number(process.env.REGION_CACHE_TTL_MS);
  if (Number.isFinite(envOverride) && envOverride > 0) {
    return Math.floor(envOverride);
  }

  const settings = getSettings();
  const regionDays = settings.cache.regionTtlDays[regionCode.toLowerCase()];
  const days = regionDays ?? settings.cache.defaultTtlDays;
  return Math.round(days * DAY_MS);
};
