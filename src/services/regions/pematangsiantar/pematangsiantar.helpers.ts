import { CctvCamera } from "@dataTypes/cctv.types";
import {
  PEMATANGSIANTAR_REGION_CODE,
  PEMATANGSIANTAR_SOURCE_PAGE_URL,
  PEMATANGSIANTAR_STREAM_BASE_URL,
} from "./pematangsiantar.constants";

const cleanText = (value: unknown): string => {
  return String(value ?? "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const extractArrayLiteral = (html: string, varName: string): string => {
  const regex = new RegExp(`const\\s+${varName}\\s*=\\s*(\\[[\\s\\S]*?\\]);`);
  const match = html.match(regex);
  return match?.[1] ?? "";
};

const extractQuotedField = (block: string, fieldName: string): string => {
  const regex = new RegExp(
    `\\b${fieldName}\\s*:\\s*(?:'([^']*)'|"([^"]*)")`,
    "i"
  );
  const match = block.match(regex);
  return cleanText(match?.[1] ?? match?.[2] ?? "");
};

const parseCamerasFromArraySource = (
  arraySource: string,
  cameras: CctvCamera[],
  seenIds: Set<string>
): void => {
  if (!arraySource) return;

  const objectRegex = /\{[^{}]*\}/g;
  let match: RegExpExecArray | null;

  while ((match = objectRegex.exec(arraySource)) !== null) {
    const block = match[0];
    const idMatch = block.match(/\bid\s*:\s*(\d+)/i);
    const id = idMatch?.[1] ?? "";
    const streamPath = extractQuotedField(block, "streamPath");
    if (!id || !streamPath || seenIds.has(id)) continue;
    seenIds.add(id);

    const title = extractQuotedField(block, "title") || `CCTV ${id}`;
    const section = extractQuotedField(block, "section");

    let lat: number | null = null;
    let lng: number | null = null;
    const coordMatch = block.match(
      /\bcoordinates\s*:\s*\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]/i
    );
    if (coordMatch) {
      const parsedLat = Number(coordMatch[1]);
      const parsedLng = Number(coordMatch[2]);
      if (
        Number.isFinite(parsedLat) &&
        Number.isFinite(parsedLng) &&
        parsedLat !== 0 &&
        parsedLng !== 0 &&
        parsedLat >= -90 &&
        parsedLat <= 90 &&
        parsedLng >= -180 &&
        parsedLng <= 180
      ) {
        lat = parsedLat;
        lng = parsedLng;
      }
    }

    cameras.push({
      id,
      region: PEMATANGSIANTAR_REGION_CODE,
      name: title,
      lat,
      lng,
      streamUrl: `${PEMATANGSIANTAR_STREAM_BASE_URL}/${encodeURIComponent(
        streamPath
      )}/index.m3u8`,
      sourcePageUrl: PEMATANGSIANTAR_SOURCE_PAGE_URL,
      agency: "DISKOMINFO KOTA PEMATANGSIANTAR",
      raw: {
        streamPath,
        ...(section ? { section } : {}),
      },
    });
  }
};

export const parsePematangsiantarCamerasFromHtml = (
  html: string
): CctvCamera[] => {
  const cameras: CctvCamera[] = [];
  const seenIds = new Set<string>();

  parseCamerasFromArraySource(
    extractArrayLiteral(html, "mediamtxData"),
    cameras,
    seenIds
  );
  parseCamerasFromArraySource(
    extractArrayLiteral(html, "terminalTanjungPinggirData"),
    cameras,
    seenIds
  );

  return cameras;
};
