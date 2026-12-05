import { Router } from "express";
import {
  validateParams,
  validateQuery,
} from "@middlewares/validationMiddlewareNew";
import {
  captureClip,
  captureScreenshot,
  captureUnifiedClip,
  captureUnifiedSnapshot,
  getAllNearestCameras,
  getCameraDetail,
  getNearestCameras,
  getRegions,
  listCameras,
  searchAllCameras,
} from "@controllers/cctv";
import {
  cameraParamsSchema,
  captureClipQuerySchema,
  captureScreenshotQuerySchema,
  listCamerasQuerySchema,
  nearestCamerasQuerySchema,
  regionParamSchema,
  unifiedClipQuerySchema,
  unifiedNearestQuerySchema,
  unifiedSearchQuerySchema,
  unifiedSnapshotQuerySchema,
} from "@controllers/cctv/validation";

const router = Router();

router.get("/regions", getRegions);

// Unified cross-region endpoints (MUST be registered before /:region)
router.get(
  "/search",
  validateQuery(unifiedSearchQuerySchema),
  searchAllCameras
);

router.get(
  "/all",
  validateQuery(unifiedSearchQuerySchema),
  searchAllCameras
);

router.get(
  "/nearest",
  validateQuery(unifiedNearestQuerySchema),
  getAllNearestCameras
);

router.get(
  "/snapshot",
  validateQuery(unifiedSnapshotQuerySchema),
  captureUnifiedSnapshot
);

router.get(
  "/clip",
  validateQuery(unifiedClipQuerySchema),
  captureUnifiedClip
);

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
