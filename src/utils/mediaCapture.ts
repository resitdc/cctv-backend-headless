import { spawn } from "child_process";
import https from "https";
import fs from "fs/promises";
import os from "os";
import path from "path";
import crypto from "crypto";
import axios from "axios";
import { getSettings } from "@config/settings";
import {
  MediaCaptureOutput,
  ScreenshotFormat,
} from "@dataTypes/cctv.types";
import { BadGatewayError, GatewayTimeoutError } from "./errors";

export interface FfmpegCaptureParams {
  streamUrl: string;
  headers?: Record<string, string>;
  timeoutMs?: number;
}

export interface FfmpegScreenshotParams extends FfmpegCaptureParams {
  format?: ScreenshotFormat;
  width?: number;
}

export interface FfmpegClipParams extends FfmpegCaptureParams {
  durationSeconds?: number;
  width?: number;
}

export interface BufferedMediaCaptureParams {
  inputBuffer: Buffer;
  inputExtension: string;
  inputFormat?: string;
  inputArgs?: string[];
  timeoutMs?: number;
}

export interface BufferedScreenshotParams extends BufferedMediaCaptureParams {
  format?: ScreenshotFormat;
  width?: number;
}

export interface BufferedClipParams extends BufferedMediaCaptureParams {
  durationSeconds?: number;
  width?: number;
}

const SCREENSHOT_MIME_TYPES: Record<ScreenshotFormat, string> = {
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

const formatFfmpegHeaders = (headers?: Record<string, string>): string | null => {
  if (!headers) return null;
  const entries = Object.entries(headers).filter(([, value]) => Boolean(value));
  if (entries.length === 0) return null;
  return entries.map(([key, value]) => `${key}: ${value}`).join("\r\n") + "\r\n";
};

const isHlsStream = (streamUrl: string): boolean => {
  return /\.m3u8?(\?.*)?$/i.test(streamUrl);
};

const runFfmpeg = (args: string[], timeoutMs: number): Promise<void> => {
  return new Promise((resolve, reject) => {
    const child = spawn(getSettings().capture.ffmpegPath, args, {
      stdio: ["ignore", "ignore", "pipe"],
    });

    let stderr = "";
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, timeoutMs);

    child.stderr.on("data", (chunk: Buffer) => {
      if (stderr.length < 4096) {
        stderr += chunk.toString("utf8");
      }
    });

    child.on("error", (err) => {
      clearTimeout(timer);
      reject(new BadGatewayError(`Failed to execute ffmpeg: ${err.message}`));
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      if (timedOut) {
        return reject(
          new GatewayTimeoutError(
            `Stream capture timed out after ${timeoutMs}ms`
          )
        );
      }
      if (code !== 0) {
        const detail = stderr.trim().split("\n").slice(-3).join(" | ");
        return reject(
          new BadGatewayError(
            `Failed to capture stream (ffmpeg exit ${code})${detail ? `: ${detail}` : ""}`
          )
        );
      }
      resolve();
    });
  });
};

const withTempFile = async <T>(
  extension: string,
  fn: (outputPath: string) => Promise<T>
): Promise<T> => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "cctv-capture-"));
  const outputPath = path.join(
    tmpDir,
    `${crypto.randomUUID()}.${extension}`
  );
  try {
    return await fn(outputPath);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => undefined);
  }
};

const buildInputArgs = (
  streamUrl: string,
  headers?: Record<string, string>,
  timeoutMs: number = getSettings().capture.timeoutMs,
  liveStartIndex: number = getSettings().capture.hlsLiveStartIndexScreenshot
): string[] => {
  const args: string[] = ["-y", "-loglevel", "error"];
  const formattedHeaders = formatFfmpegHeaders(headers);

  if (formattedHeaders) {
    args.push("-headers", formattedHeaders);
  }

  // Network I/O timeout in microseconds so dead sockets fail fast instead of hanging.
  const rwTimeoutUs = Math.max(5000, Math.floor(timeoutMs * 0.8)) * 1000;
  args.push("-rw_timeout", String(rwTimeoutUs));

  if (isHlsStream(streamUrl)) {
    // Allow .hls.fmp4 / fragmented MP4 HLS segments and jump near the live edge.
    args.push("-allowed_extensions", "ALL", "-extension_picky", "0");
    args.push("-live_start_index", String(liveStartIndex));
  }

  args.push("-i", streamUrl);
  return args;
};

/**
 * Captures a single live frame from a CCTV stream as an image buffer.
 * Never upscales low-resolution cameras (uses `min(iw, maxWidth)` with Lanczos)
 * and applies subtle luma sharpening for crisp, artifact-free frames.
 */
export const captureStreamScreenshot = async ({
  streamUrl,
  headers,
  format = getSettings().capture.defaultScreenshotFormat,
  width,
  timeoutMs = getSettings().capture.timeoutMs,
}: FfmpegScreenshotParams): Promise<MediaCaptureOutput> => {
  const ext = format === "jpeg" ? "jpg" : format;
  const liveStartIndex = getSettings().capture.hlsLiveStartIndexScreenshot;
  const maxWidth = width ?? 1920;

  return withTempFile(ext, async (outputPath) => {
    const args = buildInputArgs(streamUrl, headers, timeoutMs, liveStartIndex);

    // Preserve native resolution (never upscale SD cameras; cap HD cleanly via Lanczos)
    // and apply gentle luma-only sharpening so edges/text stay crisp without halos.
    args.push(
      "-vf",
      `scale='min(iw,${maxWidth})':-2:flags=lanczos,unsharp=5:5:0.5:5:5:0.0`
    );

    args.push("-frames:v", "1");

    if (format === "jpeg") {
      args.push("-q:v", "1", "-qmin", "1");
    } else if (format === "png") {
      args.push("-compression_level", "6");
    } else if (format === "webp") {
      args.push("-quality", "92");
    }

    args.push(outputPath);

    await runFfmpeg(args, timeoutMs);
    const buffer = await fs.readFile(outputPath);

    return {
      buffer,
      mimeType: SCREENSHOT_MIME_TYPES[format],
      extension: ext,
      sizeBytes: buffer.length,
      capturedAt: new Date().toISOString(),
    };
  });
};

/**
 * Captures a short live MP4 video clip (default 4 seconds) from a CCTV stream.
 * Preserves native resolution up to `maxWidth` (default 1280px) with clean H.264 encoding.
 */
export const captureStreamClip = async ({
  streamUrl,
  headers,
  durationSeconds = getSettings().capture.defaultClipDurationSeconds,
  width,
  timeoutMs = getSettings().capture.timeoutMs,
}: FfmpegClipParams): Promise<MediaCaptureOutput> => {
  const liveStartIndex = getSettings().capture.hlsLiveStartIndexClip;
  const maxWidth = width ?? 1280;

  return withTempFile("mp4", async (outputPath) => {
    const args = buildInputArgs(streamUrl, headers, timeoutMs, liveStartIndex);

    // Reset live stream PTS to zero (fixes MediaMTX/non-zero-PTS HLS streams where `-t` otherwise encodes 0 frames),
    // never upscale SD cameras, cleanly cap HD with Lanczos, and guarantee even dimensions for yuv420p.
    args.push(
      "-vf",
      `setpts=PTS-STARTPTS,scale='min(iw,${maxWidth})':-2:flags=lanczos,scale=trunc(iw/2)*2:trunc(ih/2)*2`
    );

    args.push(
      "-t",
      String(durationSeconds),
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "20",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      "-an",
      outputPath
    );

    await runFfmpeg(args, timeoutMs);
    const buffer = await fs.readFile(outputPath);

    return {
      buffer,
      mimeType: "video/mp4",
      extension: "mp4",
      sizeBytes: buffer.length,
      capturedAt: new Date().toISOString(),
      durationSeconds,
    };
  });
};

/**
 * Captures a single live frame from an already-fetched media buffer (e.g., MPEG-TS segments
 * fetched through an IP-bound cookie jar, or FLV chunks streamed over WebSocket).
 */
export const captureBufferedScreenshot = async ({
  inputBuffer,
  inputExtension,
  inputFormat,
  inputArgs,
  format = getSettings().capture.defaultScreenshotFormat,
  width,
  timeoutMs = getSettings().capture.timeoutMs,
}: BufferedScreenshotParams): Promise<MediaCaptureOutput> => {
  const ext = format === "jpeg" ? "jpg" : format;
  const maxWidth = width ?? 1920;

  return withTempFile(ext, async (outputPath) => {
    const inputPath = path.join(
      path.dirname(outputPath),
      `input.${inputExtension.replace(/^\./, "")}`
    );
    await fs.writeFile(inputPath, inputBuffer);

    const args: string[] = ["-y", "-loglevel", "error"];
    if (inputArgs && inputArgs.length > 0) {
      args.push(...inputArgs);
    }
    if (inputFormat) {
      args.push("-f", inputFormat);
    }
    args.push(
      "-i",
      inputPath,
      "-vf",
      `scale='min(iw,${maxWidth})':-2:flags=lanczos,unsharp=5:5:0.5:5:5:0.0`,
      "-frames:v",
      "1"
    );

    if (format === "jpeg") {
      args.push("-q:v", "1", "-qmin", "1");
    } else if (format === "png") {
      args.push("-compression_level", "6");
    } else if (format === "webp") {
      args.push("-quality", "92");
    }

    args.push(outputPath);

    await runFfmpeg(args, timeoutMs);
    const buffer = await fs.readFile(outputPath);

    return {
      buffer,
      mimeType: SCREENSHOT_MIME_TYPES[format],
      extension: ext,
      sizeBytes: buffer.length,
      capturedAt: new Date().toISOString(),
    };
  });
};

/**
 * Transcodes a short MP4 video clip from an already-fetched media buffer (e.g., concatenated
 * MPEG-TS segments or FLV stream buffer).
 */
export const captureBufferedClip = async ({
  inputBuffer,
  inputExtension,
  inputFormat,
  inputArgs,
  durationSeconds = getSettings().capture.defaultClipDurationSeconds,
  width,
  timeoutMs = getSettings().capture.timeoutMs,
}: BufferedClipParams): Promise<MediaCaptureOutput> => {
  const maxWidth = width ?? 1280;

  return withTempFile("mp4", async (outputPath) => {
    const inputPath = path.join(
      path.dirname(outputPath),
      `input.${inputExtension.replace(/^\./, "")}`
    );
    await fs.writeFile(inputPath, inputBuffer);

    const args: string[] = ["-y", "-loglevel", "error"];
    if (inputArgs && inputArgs.length > 0) {
      args.push(...inputArgs);
    }
    if (inputFormat) {
      args.push("-f", inputFormat);
    }
    args.push(
      "-i",
      inputPath,
      "-vf",
      `setpts=PTS-STARTPTS,scale='min(iw,${maxWidth})':-2:flags=lanczos,scale=trunc(iw/2)*2:trunc(ih/2)*2`,
      "-t",
      String(durationSeconds),
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "20",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      "-an",
      outputPath
    );

    await runFfmpeg(args, timeoutMs);
    const buffer = await fs.readFile(outputPath);

    return {
      buffer,
      mimeType: "video/mp4",
      extension: "mp4",
      sizeBytes: buffer.length,
      capturedAt: new Date().toISOString(),
      durationSeconds,
    };
  });
};

export interface AxiosHlsCaptureParams {
  streamUrl: string;
  headers?: Record<string, string>;
  httpsAgent?: https.Agent;
  timeoutMs?: number;
}

export interface AxiosHlsScreenshotParams extends AxiosHlsCaptureParams {
  format?: ScreenshotFormat;
  width?: number;
}

export interface AxiosHlsClipParams extends AxiosHlsCaptureParams {
  durationSeconds?: number;
  width?: number;
}

interface ParsedMpegTsSegment {
  url: string;
  duration: number;
}

const sleepMs = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const parseMpegTsPlaylist = (
  playlistText: string,
  playlistUrl: string
): ParsedMpegTsSegment[] => {
  const lines = playlistText.split(/\r?\n/).map((line) => line.trim());
  const segments: ParsedMpegTsSegment[] = [];
  let pendingDuration = 2;

  for (const line of lines) {
    if (!line) continue;
    if (line.startsWith("#EXTINF:")) {
      const value = Number(line.slice(8).split(",")[0]?.trim());
      if (Number.isFinite(value) && value > 0) {
        pendingDuration = value;
      }
      continue;
    }
    if (line.startsWith("#")) continue;

    segments.push({
      url: new URL(line, playlistUrl).toString(),
      duration: pendingDuration,
    });
    pendingDuration = 2;
  }

  return segments;
};

const fetchAxiosHlsTsBuffer = async ({
  streamUrl,
  headers,
  httpsAgent,
  timeoutMs = getSettings().capture.timeoutMs,
  targetDurationSeconds,
}: AxiosHlsCaptureParams & { targetDurationSeconds: number }): Promise<Buffer> => {
  const requestTimeout = Math.min(timeoutMs, getSettings().upstream.requestTimeoutMs);
  const deadline = Date.now() + Math.max(4000, timeoutMs - 4000);
  const downloadedUrls = new Set<string>();
  const chunks: Buffer[] = [];
  let collectedSeconds = 0;
  let mediaPlaylistUrl = streamUrl;

  while (collectedSeconds < targetDurationSeconds) {
    const playlistRes = await axios.get<string>(mediaPlaylistUrl, {
      headers,
      httpsAgent,
      responseType: "text",
      timeout: requestTimeout,
      validateStatus: () => true,
    });

    if (playlistRes.status !== 200 || !String(playlistRes.data).includes("#EXTM3U")) {
      throw new BadGatewayError(
        `HLS playlist unavailable (HTTP ${playlistRes.status})`
      );
    }

    const body = String(playlistRes.data);
    // Resolve master playlist to first media variant if needed.
    if (body.includes("#EXT-X-STREAM-INF")) {
      const variantLine = body
        .split(/\r?\n/)
        .map((line) => line.trim())
        .find((line) => line && !line.startsWith("#"));
      if (variantLine) {
        mediaPlaylistUrl = new URL(variantLine, mediaPlaylistUrl).toString();
        continue;
      }
    }

    const segments = parseMpegTsPlaylist(body, mediaPlaylistUrl);
    if (segments.length === 0) {
      throw new BadGatewayError("HLS playlist returned no segments");
    }

    let selected: ParsedMpegTsSegment[];
    if (chunks.length === 0) {
      if (targetDurationSeconds <= 1) {
        selected = [segments[segments.length - 1]];
      } else {
        selected = [];
        let acc = 0;
        for (let i = segments.length - 1; i >= 0; i--) {
          selected.unshift(segments[i]);
          acc += segments[i].duration;
          if (acc >= targetDurationSeconds + 1) break;
        }
      }
    } else {
      selected = segments.filter((seg) => !downloadedUrls.has(seg.url));
    }

    for (const seg of selected) {
      if (downloadedUrls.has(seg.url)) continue;
      const segRes = await axios.get<ArrayBuffer>(seg.url, {
        headers,
        httpsAgent,
        responseType: "arraybuffer",
        timeout: requestTimeout,
        validateStatus: () => true,
      });
      if (segRes.status !== 200 || !segRes.data || segRes.data.byteLength === 0) {
        throw new BadGatewayError(
          `Failed to fetch HLS segment (HTTP ${segRes.status})`
        );
      }
      downloadedUrls.add(seg.url);
      chunks.push(Buffer.from(segRes.data));
      collectedSeconds += seg.duration;
      if (collectedSeconds >= targetDurationSeconds + 0.5) break;
    }

    if (collectedSeconds >= targetDurationSeconds || Date.now() >= deadline) {
      break;
    }
    await sleepMs(1200);
  }

  if (chunks.length === 0) {
    throw new BadGatewayError("No MPEG-TS segments fetched from HLS stream");
  }

  return Buffer.concat(chunks);
};

/**
 * Fetches live MPEG-TS HLS segments over Node/axios (supporting scoped httpsAgent for
 * servers missing intermediate TLS certificates) and captures a single frame via FFmpeg.
 */
export const captureAxiosHlsScreenshot = async ({
  streamUrl,
  headers,
  httpsAgent,
  format = getSettings().capture.defaultScreenshotFormat,
  width,
  timeoutMs = getSettings().capture.timeoutMs,
}: AxiosHlsScreenshotParams): Promise<MediaCaptureOutput> => {
  const tsBuffer = await fetchAxiosHlsTsBuffer({
    streamUrl,
    headers,
    httpsAgent,
    timeoutMs,
    targetDurationSeconds: 0.5,
  });

  return captureBufferedScreenshot({
    inputBuffer: tsBuffer,
    inputExtension: "ts",
    inputFormat: "mpegts",
    format,
    width,
    timeoutMs,
  });
};

/**
 * Fetches live MPEG-TS HLS segments over Node/axios and transcodes an MP4 clip via FFmpeg.
 */
export const captureAxiosHlsClip = async ({
  streamUrl,
  headers,
  httpsAgent,
  durationSeconds = getSettings().capture.defaultClipDurationSeconds,
  width,
  timeoutMs = getSettings().capture.timeoutMs,
}: AxiosHlsClipParams): Promise<MediaCaptureOutput> => {
  const tsBuffer = await fetchAxiosHlsTsBuffer({
    streamUrl,
    headers,
    httpsAgent,
    timeoutMs,
    targetDurationSeconds: durationSeconds,
  });

  return captureBufferedClip({
    inputBuffer: tsBuffer,
    inputExtension: "ts",
    inputFormat: "mpegts",
    durationSeconds,
    width,
    timeoutMs,
  });
};
