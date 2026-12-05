import fs from "fs/promises";
import path from "path";
import { LRUCache } from "lru-cache";
import {
  getCacheDirectory,
  getRegionCacheTtlMs,
  getSettings,
} from "@config/settings";
import { CctvCamera } from "@dataTypes/cctv.types";

interface PersistedRegionCache {
  region: string;
  cachedAt: string;
  expiresAt: string;
  total: number;
  cameras: CctvCamera[];
}

class RegionCameraCache {
  private readonly memoryCache = new LRUCache<string, CctvCamera[]>({
    max: getSettings().cache.maxMemoryEntries,
    ttl: getRegionCacheTtlMs("default"),
  });

  private readonly inFlightLoads = new Map<string, Promise<CctvCamera[]>>();

  private getFilePath(regionCode: string): string {
    const safeKey = regionCode.replace(/[^a-z0-9_-]/gi, "_").toLowerCase();
    return path.join(getCacheDirectory(), `${safeKey}.json`);
  }

  async get(regionCode: string): Promise<CctvCamera[] | null> {
    if (!getSettings().cache.enabled) {
      return null;
    }

    const key = regionCode.toLowerCase();
    const inMemory = this.memoryCache.get(key);
    if (inMemory) {
      return inMemory;
    }

    const filePath = this.getFilePath(key);
    try {
      const raw = await fs.readFile(filePath, "utf8");
      const parsed = JSON.parse(raw) as PersistedRegionCache;
      const cachedAtMs = Date.parse(parsed.cachedAt);
      const fileExpiresAtMs = Date.parse(parsed.expiresAt);
      const configuredExpiresAtMs = Number.isFinite(cachedAtMs)
        ? cachedAtMs + getRegionCacheTtlMs(key)
        : fileExpiresAtMs;
      const effectiveExpiresAtMs = Math.min(
        Number.isFinite(fileExpiresAtMs) ? fileExpiresAtMs : configuredExpiresAtMs,
        configuredExpiresAtMs
      );

      if (
        !Array.isArray(parsed.cameras) ||
        !Number.isFinite(effectiveExpiresAtMs) ||
        Date.now() >= effectiveExpiresAtMs
      ) {
        return null;
      }

      const remainingTtl = Math.max(1000, effectiveExpiresAtMs - Date.now());
      this.memoryCache.set(key, parsed.cameras, { ttl: remainingTtl });
      return parsed.cameras;
    } catch {
      return null;
    }
  }

  async set(
    regionCode: string,
    cameras: CctvCamera[],
    timestamps?: { cachedAt: string; expiresAt: string }
  ): Promise<void> {
    if (!getSettings().cache.enabled) {
      return;
    }

    const key = regionCode.toLowerCase();
    const now = Date.now();
    const ttlMs = getRegionCacheTtlMs(key);
    const cachedAt = timestamps?.cachedAt || new Date(now).toISOString();
    const expiresAt =
      timestamps?.expiresAt || new Date(now + ttlMs).toISOString();
    const remainingTtl = Math.max(1000, Date.parse(expiresAt) - now);

    const payload: PersistedRegionCache = {
      region: key,
      cachedAt,
      expiresAt,
      total: cameras.length,
      cameras,
    };

    this.memoryCache.set(key, cameras, { ttl: remainingTtl });

    const cacheDir = getCacheDirectory();
    await fs.mkdir(cacheDir, { recursive: true });
    const filePath = this.getFilePath(key);
    const tmpPath = `${filePath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(payload, null, 2), "utf8");
    await fs.rename(tmpPath, filePath);
  }

  async updateCamera(
    regionCode: string,
    updatedCamera: CctvCamera
  ): Promise<void> {
    if (!getSettings().cache.enabled) {
      return;
    }

    const key = regionCode.toLowerCase();
    const cameras = await this.get(key);
    if (!cameras) return;

    const index = cameras.findIndex((cam) => cam.id === updatedCamera.id);
    if (index === -1) return;

    const nextCameras = [...cameras];
    nextCameras[index] = updatedCamera;

    let timestamps: { cachedAt: string; expiresAt: string } | undefined;
    try {
      const raw = await fs.readFile(this.getFilePath(key), "utf8");
      const parsed = JSON.parse(raw) as PersistedRegionCache;
      if (parsed.cachedAt && parsed.expiresAt) {
        timestamps = {
          cachedAt: parsed.cachedAt,
          expiresAt: parsed.expiresAt,
        };
      }
    } catch {
      // Fall back to fresh timestamps if disk read fails
    }

    await this.set(key, nextCameras, timestamps);
  }

  async getOrLoad(
    regionCode: string,
    forceRefresh: boolean,
    loader: () => Promise<CctvCamera[]>
  ): Promise<CctvCamera[]> {
    const key = regionCode.toLowerCase();

    if (!forceRefresh) {
      const cached = await this.get(key);
      if (cached) {
        return cached;
      }
    }

    const existingLoad = this.inFlightLoads.get(key);
    if (existingLoad) {
      return existingLoad;
    }

    const loadPromise = (async () => {
      try {
        const cameras = await loader();
        await this.set(key, cameras);
        return cameras;
      } finally {
        this.inFlightLoads.delete(key);
      }
    })();

    this.inFlightLoads.set(key, loadPromise);
    return loadPromise;
  }
}

export default new RegionCameraCache();
