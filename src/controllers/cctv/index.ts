import { Request, Response, NextFunction } from "express";
import cctvService from "@services/cctv/Cctv.service";
import {
  CaptureOutputMode,
  CctvCamera,
  MediaCaptureOutput,
  ScreenshotFormat,
} from "@dataTypes/cctv.types";
import { successListResponse, successResponse } from "@utils/response";
import { getSettings } from "@config/settings";

const parseBoolean = (value: unknown, defaultValue = false): boolean => {
  if (value === undefined || value === null || value === "") return defaultValue;
  return value === true || value === "true" || value === "1";
};

const parseRegionsList = (
  regionsParam?: unknown,
  regionParam?: unknown
): string[] | undefined => {
  const combined = [regionsParam, regionParam]
    .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
    .join(",");
  if (!combined) return undefined;
  const list = combined
    .split(",")
    .map((r) => r.trim().toLowerCase())
    .filter(Boolean);
  return list.length > 0 ? Array.from(new Set(list)) : undefined;
};

const parseOptionalNumber = (value: unknown): number | undefined => {
  if (value === undefined || value === null || value === "") return undefined;
  const num = Number(value);
  return Number.isFinite(num) ? num : undefined;
};

const sendCaptureResponse = (
  res: Response,
  camera: CctvCamera,
  capture: MediaCaptureOutput,
  output: CaptureOutputMode,
  successMessage: string
) => {
  if (output === "base64" || output === "json") {
    const base64 = capture.buffer.toString("base64");
    return successResponse(
      res,
      200,
      {
        camera,
        mimeType: capture.mimeType,
        extension: capture.extension,
        sizeBytes: capture.sizeBytes,
        ...(capture.durationSeconds !== undefined
          ? { durationSeconds: capture.durationSeconds }
          : {}),
        capturedAt: capture.capturedAt,
        base64,
        dataUri: `data:${capture.mimeType};base64,${base64}`,
      },
      successMessage
    );
  }

  res.setHeader("Content-Type", capture.mimeType);
  res.setHeader("Content-Length", String(capture.sizeBytes));
  res.setHeader(
    "Content-Disposition",
    `inline; filename="${camera.region}-${camera.id}.${capture.extension}"`
  );
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Camera-Id", camera.id);
  res.setHeader("X-Camera-Region", camera.region);
  res.setHeader("X-Captured-At", capture.capturedAt);
  if (capture.durationSeconds !== undefined) {
    res.setHeader("X-Clip-Duration", String(capture.durationSeconds));
  }

  return res.status(200).send(capture.buffer);
};

export const getRegions = async (
  _req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const regions = cctvService.listRegions();
    successResponse(res, 200, regions, "Supported CCTV regions retrieved");
  } catch (error) {
    next(error);
  }
};

export const listCameras = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { region } = req.params;
    const query = req.query as Record<string, any>;
    const limit = parseInt(query.limit, 10) || 20;
    const page = parseInt(query.page, 10) || 1;

    const data = await cctvService.findAllCameras({
      region,
      limit,
      page,
      search: query.search ? String(query.search).trim() : undefined,
      agency: query.agency ? String(query.agency).trim() : undefined,
      refresh: parseBoolean(query.refresh),
    });

    successListResponse(
      res,
      200,
      data.results,
      data.total,
      limit,
      page,
      `CCTV cameras for region '${region}' retrieved`
    );
  } catch (error) {
    next(error);
  }
};

export const getNearestCameras = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { region } = req.params;
    const query = req.query as Record<string, any>;
    const lat = Number(query.lat);
    const lng = Number(query.lng);
    const limit = parseInt(query.limit, 10) || 5;

    const cameras = await cctvService.findNearestCameras({
      region,
      lat,
      lng,
      limit,
      search: query.search ? String(query.search).trim() : undefined,
      refresh: parseBoolean(query.refresh),
    });

    successResponse(
      res,
      200,
      cameras,
      `Nearest CCTV cameras for region '${region}' retrieved`
    );
  } catch (error) {
    next(error);
  }
};

export const getCameraDetail = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { region, cameraId } = req.params;
    const camera = await cctvService.findOneCamera(region, cameraId);

    successResponse(res, 200, camera, "CCTV camera detail retrieved");
  } catch (error) {
    next(error);
  }
};

export const captureScreenshot = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { region, cameraId } = req.params;
    const query = req.query as Record<string, any>;
    const format = (query.format ||
      getSettings().capture.defaultScreenshotFormat) as ScreenshotFormat;
    const width = query.width ? parseInt(query.width, 10) : undefined;
    const output = (query.output || "binary") as CaptureOutputMode;

    const { camera, capture } = await cctvService.captureScreenshot(
      region,
      cameraId,
      { format, width }
    );

    return sendCaptureResponse(
      res,
      camera,
      capture,
      output,
      "CCTV screenshot captured successfully"
    );
  } catch (error) {
    next(error);
  }
};

export const captureClip = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { region, cameraId } = req.params;
    const query = req.query as Record<string, any>;
    const durationSeconds =
      parseInt(query.duration, 10) ||
      getSettings().capture.defaultClipDurationSeconds;
    const width = query.width ? parseInt(query.width, 10) : undefined;
    const output = (query.output || "binary") as CaptureOutputMode;

    const { camera, capture } = await cctvService.captureClip(
      region,
      cameraId,
      { durationSeconds, width }
    );

    return sendCaptureResponse(
      res,
      camera,
      capture,
      output,
      "CCTV clip captured successfully"
    );
  } catch (error) {
    next(error);
  }
};

export const searchAllCameras = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const query = req.query as Record<string, any>;
    const limit = parseInt(query.limit, 10) || 20;
    const page = parseInt(query.page, 10) || 1;
    const searchQuery = String(query.q || query.search || "").trim() || undefined;
    const regions = parseRegionsList(query.regions, query.region);
    const lat = parseOptionalNumber(query.lat);
    const lng = parseOptionalNumber(query.lng);
    const maxDistanceKm = parseOptionalNumber(query.maxDistanceKm);

    const data = await cctvService.searchAllCameras({
      query: searchQuery,
      regions,
      lat,
      lng,
      maxDistanceKm,
      limit,
      page,
      geocodeFallback: parseBoolean(query.geocodeFallback, true),
      refresh: parseBoolean(query.refresh, false),
    });

    const pageCount = limit > 0 ? Math.ceil(data.total / limit) : 0;
    return res.status(200).json({
      success: true,
      message: "Unified CCTV search completed",
      results: data.results,
      meta: {
        matchStrategy: data.matchStrategy,
        detectedRegions: data.detectedRegions,
        ...(data.resolvedLocation
          ? { resolvedLocation: data.resolvedLocation }
          : {}),
        ...(data.resolvedAddress
          ? { resolvedAddress: data.resolvedAddress }
          : {}),
        ...(data.failedRegions && data.failedRegions.length > 0
          ? { failedRegions: data.failedRegions }
          : {}),
      },
      pagination: {
        total: data.total,
        limit,
        totalPage: pageCount,
        totalData: data.total,
        page,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getAllNearestCameras = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const query = req.query as Record<string, any>;
    const lat = Number(query.lat);
    const lng = Number(query.lng);
    const limit = parseInt(query.limit, 10) || 5;
    const maxDistanceKm = parseOptionalNumber(query.maxDistanceKm);
    const regions = parseRegionsList(query.regions, query.region);
    const search = String(query.search || query.q || "").trim() || undefined;

    const data = await cctvService.findAllNearestCameras({
      lat,
      lng,
      limit,
      maxDistanceKm,
      regions,
      search,
      refresh: parseBoolean(query.refresh, false),
    });

    return res.status(200).json({
      success: true,
      message: "Nearest CCTV cameras across regions retrieved",
      results: data.results,
      meta: {
        matchStrategy: data.matchStrategy,
        detectedRegions: data.detectedRegions,
        ...(data.resolvedAddress
          ? { resolvedAddress: data.resolvedAddress }
          : {}),
        ...(data.failedRegions && data.failedRegions.length > 0
          ? { failedRegions: data.failedRegions }
          : {}),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const captureUnifiedSnapshot = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const query = req.query as Record<string, any>;
    const searchQuery = String(query.q || query.search || "").trim() || undefined;
    const lat = parseOptionalNumber(query.lat);
    const lng = parseOptionalNumber(query.lng);
    const regions = parseRegionsList(query.regions, query.region);
    const maxCandidates = parseInt(query.maxCandidates, 10) || 4;
    const maxDistanceKm = parseOptionalNumber(query.maxDistanceKm) ?? 25;
    const format = (query.format ||
      getSettings().capture.defaultScreenshotFormat) as ScreenshotFormat;
    const width = query.width ? parseInt(query.width, 10) : undefined;
    const output = (query.output || "binary") as CaptureOutputMode;

    const result = await cctvService.captureUnifiedSnapshot({
      query: searchQuery,
      lat,
      lng,
      regions,
      maxCandidates,
      maxDistanceKm,
      format,
      width,
      refresh: parseBoolean(query.refresh, false),
    });

    if (output === "base64" || output === "json") {
      const base64 = result.capture.buffer.toString("base64");
      return successResponse(
        res,
        200,
        {
          camera: result.camera,
          matchStrategy: result.matchStrategy,
          ...(result.resolvedLocation
            ? { resolvedLocation: result.resolvedLocation }
            : {}),
          ...(result.resolvedAddress
            ? { resolvedAddress: result.resolvedAddress }
            : {}),
          candidates: result.candidates,
          failedAttempts: result.failedAttempts,
          mimeType: result.capture.mimeType,
          extension: result.capture.extension,
          sizeBytes: result.capture.sizeBytes,
          capturedAt: result.capture.capturedAt,
          base64,
          dataUri: `data:${result.capture.mimeType};base64,${base64}`,
        },
        "Unified CCTV snapshot captured successfully"
      );
    }

    const safeHeaderName = result.camera.name
      .replace(/[^\x20-\x7E]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 180);

    res.setHeader("Content-Type", result.capture.mimeType);
    res.setHeader("Content-Length", String(result.capture.sizeBytes));
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${result.camera.region}-${result.camera.id}.${result.capture.extension}"`
    );
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Camera-Id", result.camera.id);
    res.setHeader("X-Camera-Region", result.camera.region);
    res.setHeader("X-Camera-Name", safeHeaderName);
    res.setHeader("X-Match-Strategy", result.matchStrategy);
    if (result.camera.distanceKm !== null) {
      res.setHeader("X-Distance-Km", String(result.camera.distanceKm));
    }
    res.setHeader("X-Captured-At", result.capture.capturedAt);

    return res.status(200).send(result.capture.buffer);
  } catch (error) {
    next(error);
  }
};

export const captureUnifiedClip = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const query = req.query as Record<string, any>;
    const searchQuery = String(query.q || query.search || "").trim() || undefined;
    const lat = parseOptionalNumber(query.lat);
    const lng = parseOptionalNumber(query.lng);
    const regions = parseRegionsList(query.regions, query.region);
    const maxCandidates = parseInt(query.maxCandidates, 10) || 3;
    const maxDistanceKm = parseOptionalNumber(query.maxDistanceKm) ?? 25;
    const durationSeconds =
      parseInt(query.duration, 10) ||
      getSettings().capture.defaultClipDurationSeconds;
    const width = query.width ? parseInt(query.width, 10) : undefined;
    const output = (query.output || "binary") as CaptureOutputMode;

    const result = await cctvService.captureUnifiedClip({
      query: searchQuery,
      lat,
      lng,
      regions,
      maxCandidates,
      maxDistanceKm,
      durationSeconds,
      width,
      refresh: parseBoolean(query.refresh, false),
    });

    if (output === "base64" || output === "json") {
      const base64 = result.capture.buffer.toString("base64");
      return successResponse(
        res,
        200,
        {
          camera: result.camera,
          matchStrategy: result.matchStrategy,
          ...(result.resolvedLocation
            ? { resolvedLocation: result.resolvedLocation }
            : {}),
          ...(result.resolvedAddress
            ? { resolvedAddress: result.resolvedAddress }
            : {}),
          candidates: result.candidates,
          failedAttempts: result.failedAttempts,
          mimeType: result.capture.mimeType,
          extension: result.capture.extension,
          sizeBytes: result.capture.sizeBytes,
          durationSeconds: result.capture.durationSeconds,
          capturedAt: result.capture.capturedAt,
          base64,
          dataUri: `data:${result.capture.mimeType};base64,${base64}`,
        },
        "Unified CCTV clip captured successfully"
      );
    }

    const safeHeaderName = result.camera.name
      .replace(/[^\x20-\x7E]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 180);

    res.setHeader("Content-Type", result.capture.mimeType);
    res.setHeader("Content-Length", String(result.capture.sizeBytes));
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${result.camera.region}-${result.camera.id}.${result.capture.extension}"`
    );
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Camera-Id", result.camera.id);
    res.setHeader("X-Camera-Region", result.camera.region);
    res.setHeader("X-Camera-Name", safeHeaderName);
    res.setHeader("X-Match-Strategy", result.matchStrategy);
    if (result.camera.distanceKm !== null) {
      res.setHeader("X-Distance-Km", String(result.camera.distanceKm));
    }
    if (result.capture.durationSeconds !== undefined) {
      res.setHeader("X-Clip-Duration", String(result.capture.durationSeconds));
    }
    res.setHeader("X-Captured-At", result.capture.capturedAt);

    return res.status(200).send(result.capture.buffer);
  } catch (error) {
    next(error);
  }
};
