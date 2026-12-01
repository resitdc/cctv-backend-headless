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

const parseBoolean = (value: unknown): boolean => {
  return value === true || value === "true" || value === "1";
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
