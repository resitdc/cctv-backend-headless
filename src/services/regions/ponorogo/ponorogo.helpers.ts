import { CctvCamera } from "@dataTypes/cctv.types";
import { BadGatewayError, GatewayTimeoutError } from "@utils/errors";
import {
  PONOROGO_MSE_CODECS,
  PONOROGO_ORIGIN_URL,
  PONOROGO_REGION_CODE,
  PONOROGO_SOURCE_PAGE_URL,
  PONOROGO_USER_AGENT,
} from "./ponorogo.constants";
import { PonorogoCameraItem } from "./ponorogo.types";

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

export const mapPonorogoCameras = (
  items: PonorogoCameraItem[]
): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    const id = cleanText(item.slug);
    if (!id || seenIds.has(id)) continue;
    seenIds.add(id);

    const name = cleanText(item.name) || cleanText(item.location) || id;
    const location = cleanText(item.location);
    const status = cleanText(item.status);

    cameras.push({
      id,
      region: PONOROGO_REGION_CODE,
      name,
      lat: parseCoordinate(item.latitude, -90, 90),
      lng: parseCoordinate(item.longitude, -180, 180),
      streamUrl: "",
      sourcePageUrl: PONOROGO_SOURCE_PAGE_URL,
      agency: "DISKOMINFO KAB. PONOROGO",
      raw: {
        streamProtocol: "go2rtc-ws-mse",
        ...(location ? { location } : {}),
        ...(status ? { status } : {}),
      },
    });
  }

  return cameras;
};

export interface WsMseCollectOptions {
  wsUrl: string;
  collectDurationMs: number;
  firstFrameTimeoutMs: number;
  stopWhenBytesAtLeast?: number;
  minBinaryChunks?: number;
}

/**
 * Connects to Ponorogo's go2rtc WebSocket-MSE endpoint, negotiates fMP4 streaming,
 * and collects binary fragmented MP4 chunks into a Buffer for FFmpeg capture.
 */
export const collectPonorogoWsMseBuffer = ({
  wsUrl,
  collectDurationMs,
  firstFrameTimeoutMs,
  stopWhenBytesAtLeast,
  minBinaryChunks = 1,
}: WsMseCollectOptions): Promise<Buffer> => {
  return new Promise((resolve, reject) => {
    let settled = false;
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    let collectTimer: NodeJS.Timeout | null = null;

    // Node 22 undici WebSocket accepts custom upgrade headers via the second argument.
    const ws = new WebSocket(wsUrl, {
      headers: {
        Origin: PONOROGO_ORIGIN_URL,
        "User-Agent": PONOROGO_USER_AGENT,
      },
    } as any);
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
        // Ignore teardown errors
      }
    };

    const finishSuccess = () => {
      if (settled) return;
      settled = true;
      cleanup();
      if (chunks.length === 0 || totalBytes < 32) {
        reject(
          new BadGatewayError(
            "Ponorogo WebSocket MSE stream closed without sending video frames"
          )
        );
        return;
      }
      resolve(Buffer.concat(chunks));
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
          `Ponorogo WebSocket MSE stream produced no video frames within ${firstFrameTimeoutMs}ms`
        )
      );
    }, firstFrameTimeoutMs);

    ws.onopen = () => {
      if (settled) return;
      try {
        ws.send(JSON.stringify({ type: "mse", value: PONOROGO_MSE_CODECS }));
      } catch {
        finishError(
          new BadGatewayError("Failed to send MSE negotiation to Ponorogo WS")
        );
      }
    };

    ws.onmessage = (event) => {
      if (settled) return;
      if (typeof event.data === "string") {
        // Do not propagate raw upstream go2rtc error strings (may contain internal RTSP URLs).
        try {
          const msg = JSON.parse(event.data);
          if (msg?.type === "error") {
            finishError(
              new BadGatewayError(
                "Ponorogo upstream camera stream reported an error"
              )
            );
          }
        } catch {
          // Ignore non-JSON control text
        }
        return;
      }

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

      if (chunks.length === 0) {
        clearTimeout(firstFrameTimer);
        collectTimer = setTimeout(finishSuccess, collectDurationMs);
      }

      chunks.push(buf);
      totalBytes += buf.length;

      if (
        stopWhenBytesAtLeast &&
        totalBytes >= stopWhenBytesAtLeast &&
        chunks.length >= minBinaryChunks
      ) {
        finishSuccess();
      }
    };

    ws.onerror = () => {
      finishError(
        new BadGatewayError(
          "WebSocket error while connecting to Ponorogo CCTV stream"
        )
      );
    };

    ws.onclose = () => {
      if (settled) return;
      if (chunks.length > 0 && totalBytes >= 32) {
        finishSuccess();
      } else {
        finishError(
          new BadGatewayError(
            "Ponorogo WebSocket MSE stream closed before sending video data"
          )
        );
      }
    };
  });
};
