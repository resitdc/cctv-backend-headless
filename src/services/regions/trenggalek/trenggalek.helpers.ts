import { CctvCamera } from "@dataTypes/cctv.types";
import {
  TRENGGALEK_REGION_CODE,
  TRENGGALEK_SOURCE_PAGE_URL,
  TRENGGALEK_STREAM_BASE_URL,
} from "./trenggalek.constants";
import { TrenggalekCameraSeed } from "./trenggalek.types";

export const buildTrenggalekStreamUrl = (smilSlug: string): string => {
  return `${TRENGGALEK_STREAM_BASE_URL}/smil:${encodeURIComponent(smilSlug)}.smil/playlist.m3u8`;
};

export const mapTrenggalekCamera = (seed: TrenggalekCameraSeed): CctvCamera => {
  return {
    id: seed.id,
    region: TRENGGALEK_REGION_CODE,
    name: seed.name,
    lat: null,
    lng: null,
    streamUrl: buildTrenggalekStreamUrl(seed.smilSlug),
    sourcePageUrl: TRENGGALEK_SOURCE_PAGE_URL,
    agency: "DISKOMINFO KAB. TRENGGALEK",
  };
};
