import axios from "axios";
import cctvListCache from "@cache/cctvList.cache";
import { getSettings } from "@config/settings";
import {
  CctvCamera,
  ClipOptions,
  MediaCaptureOutput,
  RegionInfo,
  ScreenshotOptions,
} from "@dataTypes/cctv.types";
import { BadGatewayError, BadRequestError } from "@utils/errors";
import {
  captureStreamClip,
  captureStreamScreenshot,
} from "@utils/mediaCapture";
import { IRegionProvider } from "../base/RegionProvider.interface";
import {
  BOGOR_PAGE_HEADERS,
  BOGOR_REGION_CODE,
  BOGOR_REGION_NAME,
  BOGOR_SOURCE_PAGE_URL,
  BOGOR_STREAM_HEADERS,
} from "./bogor.constants";
import {
  buildBogorDetailUrl,
  mapBogorCamera,
  parseBogorDetailHtml,
  parseBogorListHtml,
} from "./bogor.helpers";

export class BogorRegionService implements IRegionProvider {
  readonly regionCode = BOGOR_REGION_CODE;
  readonly regionName = BOGOR_REGION_NAME;
  readonly sourceUrl = BOGOR_SOURCE_PAGE_URL;

  private readonly inFlightDetailResolutions = new Map<
    string,
    Promise<CctvCamera>
  >();

  getRegionInfo(): RegionInfo {
    return {
      code: this.regionCode,
      name: this.regionName,
      sourceUrl: this.sourceUrl,
    };
  }

  async listCameras(forceRefresh = false): Promise<CctvCamera[]> {
    return cctvListCache.getOrLoad(
      this.regionCode,
      forceRefresh,
      async () => {
        try {
          const response = await axios.get<string>(BOGOR_SOURCE_PAGE_URL, {
            headers: BOGOR_PAGE_HEADERS,
            responseType: "text",
            timeout: getSettings().upstream.requestTimeoutMs,
          });

          if (typeof response.data !== "string") {
            throw new BadGatewayError(
              "Unexpected response format from BSW Kota Bogor CCTV page"
            );
          }

          const items = parseBogorListHtml(response.data);
          if (items.length === 0) {
            throw new BadGatewayError(
              "Could not extract CCTV list from BSW Kota Bogor HTML"
            );
          }

          return items.map(mapBogorCamera);
        } catch (error: any) {
          if (error instanceof BadGatewayError) {
            throw error;
          }
          throw new BadGatewayError(
            `Failed to fetch Kota Bogor CCTV list: ${error?.message || "Unknown error"}`
          );
        }
      }
    );
  }

  private async resolveCameraStream(camera: CctvCamera): Promise<CctvCamera> {
    if (camera.streamUrl) {
      return camera;
    }

    const existing = this.inFlightDetailResolutions.get(camera.id);
    if (existing) {
      return existing;
    }

    const promise = (async () => {
      const detailUrl = camera.sourcePageUrl || buildBogorDetailUrl(camera.id);

      try {
        const response = await axios.get<string>(detailUrl, {
          headers: {
            ...BOGOR_PAGE_HEADERS,
            Referer: BOGOR_SOURCE_PAGE_URL,
          },
          responseType: "text",
          timeout: getSettings().upstream.requestTimeoutMs,
        });

        if (typeof response.data !== "string") {
          throw new BadGatewayError(
            `Unexpected detail response format for Kota Bogor camera '${camera.id}'`
          );
        }

        const detail = parseBogorDetailHtml(response.data);
        const updatedCamera: CctvCamera = {
          ...camera,
          streamUrl: detail.streamUrl,
          raw: {
            ...(camera.raw || {}),
            detailUrl,
            detailResolved: true,
            ...(detail.locationTitle
              ? { locationTitle: detail.locationTitle }
              : {}),
          },
        };

        await cctvListCache.updateCamera(this.regionCode, updatedCamera);
        return updatedCamera;
      } catch (error: any) {
        if (error instanceof BadGatewayError) {
          throw error;
        }
        throw new BadGatewayError(
          `Failed to resolve Kota Bogor camera '${camera.id}' detail page: ${error?.message || "Unknown error"}`
        );
      } finally {
        this.inFlightDetailResolutions.delete(camera.id);
      }
    })();

    this.inFlightDetailResolutions.set(camera.id, promise);
    return promise;
  }

  async getCameraById(cameraId: string): Promise<CctvCamera | null> {
    const cameras = await this.listCameras(false);
    let found = cameras.find((cam) => cam.id === cameraId);

    if (!found) {
      const refreshed = await this.listCameras(true);
      found = refreshed.find((cam) => cam.id === cameraId);
    }

    if (!found) {
      return null;
    }

    return this.resolveCameraStream(found);
  }

  async captureScreenshot(
    camera: CctvCamera,
    options: ScreenshotOptions = {}
  ): Promise<MediaCaptureOutput> {
    const resolved = await this.resolveCameraStream(camera);
    if (!resolved.streamUrl) {
      throw new BadRequestError(
        `Camera ${resolved.id} does not have a valid stream URL`
      );
    }

    return captureStreamScreenshot({
      streamUrl: resolved.streamUrl,
      headers: {
        ...BOGOR_STREAM_HEADERS,
        Referer: resolved.sourcePageUrl || `${BOGOR_SOURCE_PAGE_URL}`,
      },
      format: options.format,
      width: options.width,
    });
  }

  async captureClip(
    camera: CctvCamera,
    options: ClipOptions = {}
  ): Promise<MediaCaptureOutput> {
    const resolved = await this.resolveCameraStream(camera);
    if (!resolved.streamUrl) {
      throw new BadRequestError(
        `Camera ${resolved.id} does not have a valid stream URL`
      );
    }

    return captureStreamClip({
      streamUrl: resolved.streamUrl,
      headers: {
        ...BOGOR_STREAM_HEADERS,
        Referer: resolved.sourcePageUrl || `${BOGOR_SOURCE_PAGE_URL}`,
      },
      durationSeconds: options.durationSeconds,
      width: options.width,
    });
  }
}
