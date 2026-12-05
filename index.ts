import express, { Application, Request, Response, NextFunction } from "express";
import cors from "cors";
import { env } from "@config/env";
import routesV1 from "@routes/v1";
import { errorHandler, errorResponse } from "@utils/response";

const app: Application = express();

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ limit: "10mb", extended: true }));

app.use(
  cors({
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"],
    origin(origin, callback) {
      if (!origin || env.corsOrigins.length === 0) {
        return callback(null, true);
      }

      if (env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("CORS blocked"), false);
    },
    credentials: true,
    exposedHeaders: [
      "Content-Disposition",
      "X-Camera-Id",
      "X-Camera-Region",
      "X-Captured-At",
      "X-Clip-Duration",
    ],
  })
);

app.use("/api/v1", routesV1);

app.use((req: Request, res: Response, _next: NextFunction) => {
  errorResponse(res, 404, `Not Found - ${req.originalUrl}`);
});

app.use(errorHandler);

const server = app.listen(env.port, "0.0.0.0", () => {
  console.log(
    `\x1b[94mCCTV Backend started on\x1b[0m \x1b[92mhttp://0.0.0.0:${env.port}\x1b[0m`
  );
});

const shutdown = (signal: string) => {
  console.log(`[Server] Received ${signal}, shutting down gracefully...`);
  server.close(() => {
    process.exit(0);
  });
  setTimeout(() => {
    console.warn("[Server] Forced exit after graceful shutdown timeout");
    process.exit(1);
  }, 10_000).unref();
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
