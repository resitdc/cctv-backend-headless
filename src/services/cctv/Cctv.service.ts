import {
  CctvCamera,
  CctvCameraWithDistance,
  ClipOptions,
  FindCamerasOptions,
  FindNearestCamerasOptions,
  MediaCaptureOutput,
  RegionInfo,
  ScreenshotOptions,
} from "@dataTypes/cctv.types";
import { NotFoundError } from "@utils/errors";
import { haversineDistanceKm } from "@utils/helpers";
import {
  getRegionProvider,
  listRegionProviders,
} from "@services/regions/registry";

export interface PaginatedCamerasResult {
  results: CctvCamera[];
  total: number;
}

export interface CameraCaptureResult {
  camera: CctvCamera;
  capture: MediaCaptureOutput;
}

export class CctvService {
  listRegions(): RegionInfo[] {
    return listRegionProviders();
  }

  async findAllCameras({
    region,
    page,
    limit,
    search,
    agency,
    refresh = false,
  }: FindCamerasOptions): Promise<PaginatedCamerasResult> {
    const provider = getRegionProvider(region);
    let cameras = await provider.listCameras(refresh);

    if (search) {
      const q = search.toLowerCase();
      cameras = cameras.filter(
        (cam) =>
          cam.name.toLowerCase().includes(q) ||
          cam.id.toLowerCase().includes(q) ||
          (cam.agency && cam.agency.toLowerCase().includes(q))
      );
    }

    if (agency) {
      const targetAgency = agency.toLowerCase();
      cameras = cameras.filter(
        (cam) => cam.agency && cam.agency.toLowerCase() === targetAgency
      );
    }

    const total = cameras.length;
    const offset = (page - 1) * limit;
    const results = cameras.slice(offset, offset + limit);

    return { results, total };
  }

  async findNearestCameras({
    region,
    lat,
    lng,
    limit,
    search,
    refresh = false,
  }: FindNearestCamerasOptions): Promise<CctvCameraWithDistance[]> {
    const provider = getRegionProvider(region);
    let cameras = await provider.listCameras(refresh);

    if (search) {
      const q = search.toLowerCase();
      cameras = cameras.filter((cam) => cam.name.toLowerCase().includes(q));
    }

    const withDistance: CctvCameraWithDistance[] = cameras
      .filter((cam) => cam.lat !== null && cam.lng !== null)
      .map((cam) => ({
        ...cam,
        distanceKm: haversineDistanceKm(
          lat,
          lng,
          cam.lat as number,
          cam.lng as number
        ),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm);

    return withDistance.slice(0, limit);
  }

  async findOneCamera(region: string, cameraId: string): Promise<CctvCamera> {
    const provider = getRegionProvider(region);
    const camera = await provider.getCameraById(cameraId);

    if (!camera) {
      throw new NotFoundError(
        `CCTV camera '${cameraId}' not found in region '${provider.regionCode}'`
      );
    }

    return camera;
  }

  async captureScreenshot(
    region: string,
    cameraId: string,
    options: ScreenshotOptions = {}
  ): Promise<CameraCaptureResult> {
    const provider = getRegionProvider(region);
    const camera = await this.findOneCamera(region, cameraId);
    const capture = await provider.captureScreenshot(camera, options);

    return { camera, capture };
  }

  async captureClip(
    region: string,
    cameraId: string,
    options: ClipOptions = {}
  ): Promise<CameraCaptureResult> {
    const provider = getRegionProvider(region);
    const camera = await this.findOneCamera(region, cameraId);
    const capture = await provider.captureClip(camera, options);

    return { camera, capture };
  }
}

export default new CctvService();
