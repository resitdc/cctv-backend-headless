import { Router } from "express";
import {
  validateParams,
  validateQuery,
} from "@middlewares/validationMiddlewareNew";
import {
  captureClip,
  captureScreenshot,
  getCameraDetail,
  getNearestCameras,
  getRegions,
  listCameras,
} from "@controllers/cctv";
import {
  cameraParamsSchema,
  captureClipQuerySchema,
  captureScreenshotQuerySchema,
  listCamerasQuerySchema,
  nearestCamerasQuerySchema,
  regionParamSchema,
} from "@controllers/cctv/validation";

const router = Router();

router.get("/regions", getRegions);

router.get(
  "/:region",
  validateParams(regionParamSchema),
  validateQuery(listCamerasQuerySchema),
  listCameras
);

router.get(
  "/:region/nearest",
  validateParams(regionParamSchema),
  validateQuery(nearestCamerasQuerySchema),
  getNearestCameras
);

router.get(
  "/:region/:cameraId",
  validateParams(cameraParamsSchema),
  getCameraDetail
);

router.get(
  "/:region/:cameraId/screenshot",
  validateParams(cameraParamsSchema),
  validateQuery(captureScreenshotQuerySchema),
  captureScreenshot
);

router.get(
  "/:region/:cameraId/clip",
  validateParams(cameraParamsSchema),
  validateQuery(captureClipQuerySchema),
  captureClip
);

export default router;
