import dotenv from "dotenv";
dotenv.config();

import {
  getRegionProvider,
  listAllRegionProviders,
} from "@services/regions/registry";
import geocodingService, {
  buildGeocodingQueryForCamera,
  CoordinateOverrideMap,
  getRegionBounds,
} from "@services/geo/Geocoding.service";
import { CctvCamera } from "@dataTypes/cctv.types";

const NOMINATIM_DELAY_MS = 1100;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const isWithinRegionWithMargin = (
  region: string,
  lat: number,
  lng: number
): boolean => {
  const bounds = getRegionBounds(region);
  if (!bounds) return true;
  const margin = 0.08; // ~8-9 km buffer for edge roads / borders
  return (
    lat >= bounds.minLat - margin &&
    lat <= bounds.maxLat + margin &&
    lng >= bounds.minLng - margin &&
    lng <= bounds.maxLng + margin
  );
};

async function main() {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const allFlag = args.includes("--all");
  const regionArgs = args.filter((a) => !a.startsWith("--"));

  const targetProviders = allFlag
    ? listAllRegionProviders()
    : (regionArgs.length > 0 ? regionArgs : ["jakarta", "bogor"]).map((r) =>
        getRegionProvider(r)
      );

  const overrides: CoordinateOverrideMap = {
    ...geocodingService.loadCoordOverrides(),
  };

  // Prune any previously saved overrides that came from empty cleaned queries (e.g. ", Kota Bogor...")
  for (const [k, v] of Object.entries(overrides)) {
    if (!v.query || v.query.trim().startsWith(",")) {
      delete overrides[k];
    }
  }

  console.log(
    `[EnrichCoords] Starting enrichment for regions: ${targetProviders
      .map((p) => p.regionCode)
      .join(", ")} (existing overrides: ${Object.keys(overrides).length}, force=${force})`
  );

  let totalAdded = 0;
  let totalSkipped = 0;
  let totalMissed = 0;

  for (const provider of targetProviders) {
    const region = provider.regionCode;
    const cameras = await provider.listCameras(false);
    const missingCoords = cameras.filter((cam) => {
      if (cam.lat !== null && cam.lng !== null) return false;
      const key = `${region.toLowerCase()}:${cam.id}`;
      if (!force && overrides[key]) {
        totalSkipped++;
        return false;
      }
      return true;
    });

    if (missingCoords.length === 0) {
      console.log(
        `[EnrichCoords] Region '${region}': all ${cameras.length} cameras already have coordinates (or overrides).`
      );
      continue;
    }

    // Group cameras by cleaned geocoding query to minimize Nominatim calls
    const queryGroups = new Map<string, CctvCamera[]>();
    for (const cam of missingCoords) {
      const q = buildGeocodingQueryForCamera(region, cam.name);
      if (!q || q.startsWith(",")) {
        totalMissed++;
        continue;
      }
      const list = queryGroups.get(q) ?? [];
      list.push(cam);
      queryGroups.set(q, list);
    }

    console.log(
      `[EnrichCoords] Region '${region}': ${missingCoords.length} camera(s) without coords grouped into ${queryGroups.size} unique geocoding queries.`
    );

    let processedQueries = 0;
    let regionAdded = 0;
    let regionMissed = 0;

    for (const [query, groupCameras] of queryGroups.entries()) {
      processedQueries++;
      const hit = await geocodingService.geocodeText(query, region);

      if (hit && isWithinRegionWithMargin(region, hit.lat, hit.lng)) {
        const now = new Date().toISOString();
        for (const cam of groupCameras) {
          const key = `${region.toLowerCase()}:${cam.id}`;
          overrides[key] = {
            lat: Number(hit.lat.toFixed(6)),
            lng: Number(hit.lng.toFixed(6)),
            query,
            displayName: hit.displayName,
            updatedAt: now,
          };
          regionAdded++;
          totalAdded++;
        }
        console.log(
          `  [${processedQueries}/${queryGroups.size}] OK (${groupCameras.length} cam) "${query}" -> (${hit.lat.toFixed(5)}, ${hit.lng.toFixed(5)})`
        );
      } else {
        regionMissed += groupCameras.length;
        totalMissed += groupCameras.length;
        console.log(
          `  [${processedQueries}/${queryGroups.size}] MISS (${groupCameras.length} cam) "${query}"${hit ? ` [out-of-bounds: ${hit.lat.toFixed(4)}, ${hit.lng.toFixed(4)}]` : ""}`
        );
      }

      if (processedQueries % 10 === 0) {
        await geocodingService.saveCoordOverrides(overrides);
      }

      if (processedQueries < queryGroups.size) {
        await sleep(NOMINATIM_DELAY_MS);
      }
    }

    await geocodingService.saveCoordOverrides(overrides);
    console.log(
      `[EnrichCoords] Region '${region}' done: +${regionAdded} enriched, ${regionMissed} missed.`
    );
  }

  console.log(
    `[EnrichCoords] Finished! Added/updated: ${totalAdded}, Skipped: ${totalSkipped}, Missed: ${totalMissed}. Saved to ${geocodingService.getOverrideFilePath()}`
  );
}

main().catch((err) => {
  console.error("[EnrichCoords] Fatal error:", err);
  process.exit(1);
});
