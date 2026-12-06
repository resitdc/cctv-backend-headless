import { CctvCamera } from "@dataTypes/cctv.types";
import { BadGatewayError, GatewayTimeoutError } from "@utils/errors";
import {
  BBWS_CITARUM_REGION_CODE,
  BBWS_CITARUM_SOURCE_PAGE_URL,
} from "./bbwsCitarum.constants";
import { BbwsCitarumRawItem } from "./bbwsCitarum.types";

const cleanText = (value: unknown): string => {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const parseCoordinate = (
  value: unknown,
  min: number,
  max: number
): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(String(value).trim());
  if (!Number.isFinite(num) || num === 0 || num < min || num > max) {
    return null;
  }
  return num;
};

export const mapBbwsCitarumCameras = (
  items: BbwsCitarumRawItem[]
): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    if (cleanText(item.usecd) !== "1001") continue;

    const wsUrl = cleanText(item.url);
    if (!wsUrl || !/^wss?:\/\//i.test(wsUrl)) continue;

    const id = cleanText(item.cctvcd);
    if (!id || seenIds.has(id)) continue;
    seenIds.add(id);

    const lat = parseCoordinate(item.lat, -11, 6);
    const lng = parseCoordinate(item.lon, 94, 142);
    const hasCoords = lat !== null && lng !== null;
    const name = cleanText(item.cctvnm) || `FFWS Citarum ${id}`;

    cameras.push({
      id,
      region: BBWS_CITARUM_REGION_CODE,
      name,
      lat: hasCoords ? lat : null,
      lng: hasCoords ? lng : null,
      streamUrl: wsUrl,
      sourcePageUrl: BBWS_CITARUM_SOURCE_PAGE_URL,
      agency: "FFWS BBWS Citarum (Ditjen SDA PU)",
      raw: {
        streamProtocol: "ws-jsmpeg",
        usecd: cleanText(item.usecd),
      },
    });
  }

  return cameras;
};

const stripJsmpegHeaderToMpegTs = (raw: Buffer): Buffer => {
  for (let i = 0; i < Math.min(raw.length, 4096); i++) {
    if (raw[i] === 0x47 && (i + 188 >= raw.length || raw[i + 188] === 0x47)) {
      return raw.subarray(i);
    }
  }
  return raw;
};

export interface CitarumWsCollectOptions {
  wsUrl: string;
  collectDurationMs: number;
  firstFrameTimeoutMs: number;
  stopWhenBytesAtLeast?: number;
  minCollectMs?: number;
}

export const collectCitarumJsmpegBuffer = ({
  wsUrl,
  collectDurationMs,
  firstFrameTimeoutMs,
  stopWhenBytesAtLeast,
  minCollectMs = 0,
}: CitarumWsCollectOptions): Promise<Buffer> => {
  return new Promise((resolve, reject) => {
    let settled = false;
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let firstDataAt = 0;
    let collectTimer: NodeJS.Timeout | null = null;

    const ws = new WebSocket(wsUrl);
    ws.binaryType = "arraybuffer";

    const cleanup = () => {
      clearTimeout(firstFrameTimer);
      if (collectTimer) {
        clearTimeout(collectTimer);
        collectTimer = null;
      }
      try {
        if (
          ws.readyState === WebSocket.OPEN ||
          ws.readyState === WebSocket.CONNECTING
        ) {
          ws.close();
        }
      } catch {
        // Ignore close errors
      }
    };

    const finishSuccess = () => {
      if (settled) return;
      settled = true;
      cleanup();
      const combined = stripJsmpegHeaderToMpegTs(Buffer.concat(chunks));
      if (combined.length < 188) {
        reject(
          new BadGatewayError(
            "FFWS BBWS Citarum WebSocket closed without MPEG-TS video data"
          )
        );
        return;
      }
      resolve(combined);
    };

    const finishError = (err: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    };

    const firstFrameTimer = setTimeout(() => {
      finishError(
        new GatewayTimeoutError(
          `FFWS BBWS Citarum WebSocket produced no frames within ${firstFrameTimeoutMs}ms`
        )
      );
    }, firstFrameTimeoutMs);

    ws.onmessage = (event) => {
      if (settled) return;
      let buf: Buffer | null = null;
      if (event.data instanceof ArrayBuffer) {
        buf = Buffer.from(event.data);
      } else if (ArrayBuffer.isView(event.data)) {
        buf = Buffer.from(
          event.data.buffer,
          event.data.byteOffset,
          event.data.byteLength
        );
      }

      if (!buf || buf.length === 0) return;

      const isJsmpHeader =
        chunks.length === 0 &&
        buf.length === 8 &&
        buf.subarray(0, 4).toString("ascii") === "jsmp";

      chunks.push(buf);
      totalBytes += buf.length;

      if (!isJsmpHeader && !firstDataAt) {
        firstDataAt = Date.now();
        clearTimeout(firstFrameTimer);
        collectTimer = setTimeout(finishSuccess, collectDurationMs);
      }

      if (
        firstDataAt &&
        stopWhenBytesAtLeast &&
        totalBytes >= stopWhenBytesAtLeast &&
        Date.now() - firstDataAt >= minCollectMs
      ) {
        finishSuccess();
      }
    };

    ws.onerror = () => {
      finishError(
        new BadGatewayError(
          `WebSocket error while connecting to FFWS BBWS Citarum stream (${wsUrl})`
        )
      );
    };

    ws.onclose = () => {
      if (settled) return;
      if (totalBytes >= 196) {
        finishSuccess();
      } else {
        finishError(
          new BadGatewayError(
            `FFWS BBWS Citarum WebSocket closed before sending video data (${wsUrl})`
          )
        );
      }
    };
  });
};
