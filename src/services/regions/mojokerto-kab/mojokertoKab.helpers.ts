import { CctvCamera } from "@dataTypes/cctv.types";
import { BadGatewayError, GatewayTimeoutError } from "@utils/errors";
import {
  MOJOKERTO_KAB_REGION_CODE,
  MOJOKERTO_KAB_SOURCE_PAGE_URL,
  MOJOKERTO_KAB_WS_BASE_URL,
} from "./mojokertoKab.constants";
import { MojokertoKabCameraItem } from "./mojokertoKab.types";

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

export const mapMojokertoKabCameras = (
  items: MojokertoKabCameraItem[]
): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  for (const item of items) {
    const id = cleanText(item.id);
    if (!id || seenIds.has(id)) continue;
    seenIds.add(id);

    const nama = cleanText(item.nama);
    const persimpangan = cleanText(item.persimpangan);
    const arah = cleanText(item.persimpanganArah);

    let displayName = nama || persimpangan || id;
    if (
      persimpangan &&
      nama &&
      !nama.toLowerCase().includes(persimpangan.toLowerCase())
    ) {
      displayName = `${persimpangan} - ${nama}`;
    }

    // Intentionally omit ipAddrs so internal LAN IPs are never cached or exposed.
    cameras.push({
      id,
      region: MOJOKERTO_KAB_REGION_CODE,
      name: displayName,
      lat: parseCoordinate(item.lat, -90, 90),
      lng: parseCoordinate(item.lng, -180, 180),
      streamUrl: `${MOJOKERTO_KAB_WS_BASE_URL}/${encodeURIComponent(id)}`,
      sourcePageUrl: MOJOKERTO_KAB_SOURCE_PAGE_URL,
      agency: persimpangan
        ? `ATCS DISHUB KAB. MOJOKERTO - ${persimpangan}`
        : "ATCS DISHUB KAB. MOJOKERTO",
      raw: {
        streamProtocol: "ws-flv",
        ...(persimpangan ? { persimpangan } : {}),
        ...(arah ? { arah } : {}),
        ...(cleanText(item.tipe) ? { tipe: cleanText(item.tipe) } : {}),
      },
    });
  }

  return cameras;
};

export interface WsFlvCollectOptions {
  wsUrl: string;
  collectDurationMs: number;
  firstFrameTimeoutMs: number;
  stopWhenBytesAtLeast?: number;
  minBinaryChunks?: number;
}

/**
 * Connects to a live FLV-over-WebSocket stream and collects raw FLV chunks into a Buffer
 * suitable for FFmpeg screenshot or clip transcoding.
 */
export const collectWebSocketFlvBuffer = ({
  wsUrl,
  collectDurationMs,
  firstFrameTimeoutMs,
  stopWhenBytesAtLeast,
  minBinaryChunks = 1,
}: WsFlvCollectOptions): Promise<Buffer> => {
  return new Promise((resolve, reject) => {
    let settled = false;
    const chunks: Buffer[] = [];
    let totalBytes = 0;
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
        // Ignore socket teardown errors
      }
    };

    const finishSuccess = () => {
      if (settled) return;
      settled = true;
      cleanup();
      if (chunks.length === 0 || totalBytes < 13) {
        reject(
          new BadGatewayError(
            "Mojokerto WebSocket stream closed without sending FLV video data"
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
          `Mojokerto WebSocket stream produced no video frames within ${firstFrameTimeoutMs}ms`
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
          `WebSocket error while connecting to Mojokerto stream (${wsUrl})`
        )
      );
    };

    ws.onclose = () => {
      if (settled) return;
      if (chunks.length > 0 && totalBytes >= 13) {
        finishSuccess();
      } else {
        finishError(
          new BadGatewayError(
            `Mojokerto WebSocket stream closed before sending video data (${wsUrl})`
          )
        );
      }
    };
  });
};
