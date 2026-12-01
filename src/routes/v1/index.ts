import { Router, Request, Response } from "express";
import cctvRoutes from "./cctv";
import { successResponse } from "@utils/response";

const router = Router();

router.get("/health", (_req: Request, res: Response) => {
  successResponse(
    res,
    200,
    {
      status: "ok",
      timestamp: new Date().toISOString(),
    },
    "CCTV headless backend is running"
  );
});

router.use("/cctv", cctvRoutes);

export default router;
