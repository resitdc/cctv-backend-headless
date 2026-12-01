import dotenv from "dotenv";
import path from "path";

dotenv.config();

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const parsePositiveInt = (value: string | undefined, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : fallback;
};

export const env = {
  port: parsePositiveInt(process.env.PORT, 3000),
  corsOrigins: (process.env.CORS_ORIGINS || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean),
  ffmpegPath: process.env.FFMPEG_PATH || "ffmpeg",
  captureTimeoutMs: parsePositiveInt(process.env.CAPTURE_TIMEOUT_MS, 25000),
  defaultClipDurationSeconds: parsePositiveInt(process.env.DEFAULT_CLIP_DURATION_SECONDS, 4),
  maxClipDurationSeconds: parsePositiveInt(process.env.MAX_CLIP_DURATION_SECONDS, 15),
  regionCacheTtlMs: parsePositiveInt(process.env.REGION_CACHE_TTL_MS, SEVEN_DAYS_MS),
  cacheDir: path.resolve(process.cwd(), process.env.CACHE_DIR || "cache"),
};
