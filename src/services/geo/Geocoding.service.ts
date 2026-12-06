import fs from "fs";
import fsPromises from "fs/promises";
import path from "path";
import axios from "axios";
import { LRUCache } from "lru-cache";
import { getCacheDirectory, getSettings } from "@config/settings";
import { CctvCamera } from "@dataTypes/cctv.types";

export interface GeocodeResult {
  lat: number;
  lng: number;
  displayName: string;
  city?: string;
  road?: string;
  suburb?: string;
}

export interface ReverseGeocodeResult {
  displayName: string;
  road?: string;
  suburb?: string;
  village?: string;
  cityDistrict?: string;
  city?: string;
  county?: string;
  state?: string;
  tokens: string[];
}

export interface CoordinateOverrideEntry {
  lat: number;
  lng: number;
  query: string;
  displayName?: string;
  updatedAt: string;
}

export type CoordinateOverrideMap = Record<string, CoordinateOverrideEntry>;

interface RegionBounds {
  region: string;
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
  citySuffix: string;
}

/**
 * Geographic bounding boxes for supported Indonesian regions.
 * Used to bias geocoding and detect when coordinates fall inside regions
 * whose upstream CCTV directory lacks native coordinates (e.g. Jakarta & Bogor).
 */
export const REGION_BOUNDS: RegionBounds[] = [
  {
    region: "jakarta",
    minLat: -6.39,
    maxLat: -6.07,
    minLng: 106.67,
    maxLng: 107.01,
    citySuffix: "DKI Jakarta, Indonesia",
  },
  {
    region: "bekasi",
    minLat: -6.4,
    maxLat: -6.16,
    minLng: 106.9,
    maxLng: 107.04,
    citySuffix: "Kota Bekasi, Jawa Barat, Indonesia",
  },
  {
    region: "bogor",
    minLat: -6.68,
    maxLat: -6.51,
    minLng: 106.72,
    maxLng: 106.87,
    citySuffix: "Kota Bogor, Jawa Barat, Indonesia",
  },
  {
    region: "ciamis",
    minLat: -7.56,
    maxLat: -7.06,
    minLng: 108.19,
    maxLng: 108.66,
    citySuffix: "Kabupaten Ciamis, Jawa Barat, Indonesia",
  },
  {
    region: "cianjur",
    minLat: -7.5,
    maxLat: -6.62,
    minLng: 106.85,
    maxLng: 107.45,
    citySuffix: "Kabupaten Cianjur, Jawa Barat, Indonesia",
  },
  {
    region: "bandung",
    minLat: -7.0,
    maxLat: -6.83,
    minLng: 107.54,
    maxLng: 107.74,
    citySuffix: "Kota Bandung, Jawa Barat, Indonesia",
  },
  {
    region: "cimahi",
    minLat: -6.93,
    maxLat: -6.83,
    minLng: 107.51,
    maxLng: 107.58,
    citySuffix: "Kota Cimahi, Jawa Barat, Indonesia",
  },
  {
    region: "cirebon",
    minLat: -6.8,
    maxLat: -6.68,
    minLng: 108.51,
    maxLng: 108.6,
    citySuffix: "Kota Cirebon, Jawa Barat, Indonesia",
  },
  {
    region: "kuningan",
    minLat: -7.15,
    maxLat: -6.78,
    minLng: 108.35,
    maxLng: 108.78,
    citySuffix: "Kabupaten Kuningan, Jawa Barat, Indonesia",
  },
  {
    region: "garut",
    minLat: -7.73,
    maxLat: -6.95,
    minLng: 107.43,
    maxLng: 108.13,
    citySuffix: "Kabupaten Garut, Jawa Barat, Indonesia",
  },
  {
    region: "bandung-barat",
    minLat: -7.12,
    maxLat: -6.68,
    minLng: 107.18,
    maxLng: 107.72,
    citySuffix: "Kabupaten Bandung Barat, Jawa Barat, Indonesia",
  },
  {
    region: "bandung-kab",
    minLat: -7.31,
    maxLat: -6.82,
    minLng: 107.25,
    maxLng: 107.94,
    citySuffix: "Kabupaten Bandung, Jawa Barat, Indonesia",
  },
  {
    region: "sumedang",
    minLat: -7.02,
    maxLat: -6.58,
    minLng: 107.72,
    maxLng: 108.22,
    citySuffix: "Kabupaten Sumedang, Jawa Barat, Indonesia",
  },
  {
    region: "sukabumi-kab",
    minLat: -7.45,
    maxLat: -6.71,
    minLng: 106.35,
    maxLng: 107.07,
    citySuffix: "Kabupaten Sukabumi, Jawa Barat, Indonesia",
  },
  {
    region: "tangerang",
    minLat: -6.26,
    maxLat: -6.1,
    minLng: 106.56,
    maxLng: 106.74,
    citySuffix: "Kota Tangerang, Banten, Indonesia",
  },
  {
    region: "tangerang-kab",
    minLat: -6.39,
    maxLat: -6.0,
    minLng: 106.35,
    maxLng: 106.72,
    citySuffix: "Kabupaten Tangerang, Banten, Indonesia",
  },
  {
    region: "tasikmalaya",
    minLat: -7.45,
    maxLat: -7.25,
    minLng: 108.15,
    maxLng: 108.32,
    citySuffix: "Kota Tasikmalaya, Jawa Barat, Indonesia",
  },
  {
    region: "tasikmalaya-kab",
    minLat: -7.83,
    maxLat: -7.05,
    minLng: 107.88,
    maxLng: 108.45,
    citySuffix: "Kabupaten Tasikmalaya, Jawa Barat, Indonesia",
  },
  {
    region: "malang",
    minLat: -8.06,
    maxLat: -7.91,
    minLng: 112.56,
    maxLng: 112.7,
    citySuffix: "Kota Malang, Jawa Timur, Indonesia",
  },
  {
    region: "gresik",
    minLat: -7.42,
    maxLat: -6.85,
    minLng: 112.35,
    maxLng: 112.75,
    citySuffix: "Kabupaten Gresik, Jawa Timur, Indonesia",
  },
  {
    region: "kediri",
    minLat: -7.88,
    maxLat: -7.76,
    minLng: 111.96,
    maxLng: 112.07,
    citySuffix: "Kota Kediri, Jawa Timur, Indonesia",
  },
  {
    region: "mojokerto-kab",
    minLat: -7.78,
    maxLat: -7.31,
    minLng: 112.33,
    maxLng: 112.68,
    citySuffix: "Kabupaten Mojokerto, Jawa Timur, Indonesia",
  },
  {
    region: "jombang",
    minLat: -7.79,
    maxLat: -7.35,
    minLng: 112.06,
    maxLng: 112.46,
    citySuffix: "Kabupaten Jombang, Jawa Timur, Indonesia",
  },
  {
    region: "situbondo",
    minLat: -8.02,
    maxLat: -7.64,
    minLng: 113.55,
    maxLng: 114.48,
    citySuffix: "Kabupaten Situbondo, Jawa Timur, Indonesia",
  },
  {
    region: "tuban",
    minLat: -7.19,
    maxLat: -6.75,
    minLng: 111.6,
    maxLng: 112.22,
    citySuffix: "Kabupaten Tuban, Jawa Timur, Indonesia",
  },
  {
    region: "trenggalek",
    minLat: -8.38,
    maxLat: -7.88,
    minLng: 111.38,
    maxLng: 111.88,
    citySuffix: "Kabupaten Trenggalek, Jawa Timur, Indonesia",
  },
  {
    region: "ponorogo",
    minLat: -8.13,
    maxLat: -7.75,
    minLng: 111.12,
    maxLng: 111.77,
    citySuffix: "Kabupaten Ponorogo, Jawa Timur, Indonesia",
  },
  {
    region: "semarang",
    minLat: -7.12,
    maxLat: -6.92,
    minLng: 110.26,
    maxLng: 110.52,
    citySuffix: "Kota Semarang, Jawa Tengah, Indonesia",
  },
  {
    region: "surakarta",
    minLat: -7.6,
    maxLat: -7.52,
    minLng: 110.77,
    maxLng: 110.87,
    citySuffix: "Kota Surakarta, Jawa Tengah, Indonesia",
  },
  {
    region: "salatiga",
    minLat: -7.38,
    maxLat: -7.29,
    minLng: 110.46,
    maxLng: 110.55,
    citySuffix: "Kota Salatiga, Jawa Tengah, Indonesia",
  },
  {
    region: "pekalongan",
    minLat: -6.93,
    maxLat: -6.85,
    minLng: 109.63,
    maxLng: 109.72,
    citySuffix: "Kota Pekalongan, Jawa Tengah, Indonesia",
  },
  {
    region: "klaten",
    minLat: -7.83,
    maxLat: -7.54,
    minLng: 110.48,
    maxLng: 110.8,
    citySuffix: "Kabupaten Klaten, Jawa Tengah, Indonesia",
  },
  {
    region: "boyolali",
    minLat: -7.62,
    maxLat: -7.23,
    minLng: 110.37,
    maxLng: 110.82,
    citySuffix: "Kabupaten Boyolali, Jawa Tengah, Indonesia",
  },
  {
    region: "jepara",
    minLat: -6.82,
    maxLat: -6.4,
    minLng: 110.58,
    maxLng: 111.02,
    citySuffix: "Kabupaten Jepara, Jawa Tengah, Indonesia",
  },
  {
    region: "wonosobo",
    minLat: -7.65,
    maxLat: -7.15,
    minLng: 109.72,
    maxLng: 110.12,
    citySuffix: "Kabupaten Wonosobo, Jawa Tengah, Indonesia",
  },
  {
    region: "karanganyar",
    minLat: -7.82,
    maxLat: -7.45,
    minLng: 110.7,
    maxLng: 111.22,
    citySuffix: "Kabupaten Karanganyar, Jawa Tengah, Indonesia",
  },
  {
    region: "sukoharjo",
    minLat: -7.83,
    maxLat: -7.52,
    minLng: 110.7,
    maxLng: 110.97,
    citySuffix: "Kabupaten Sukoharjo, Jawa Tengah, Indonesia",
  },
  {
    region: "purworejo",
    minLat: -7.93,
    maxLat: -7.52,
    minLng: 109.78,
    maxLng: 110.16,
    citySuffix: "Kabupaten Purworejo, Jawa Tengah, Indonesia",
  },
  {
    region: "magelang",
    minLat: -7.52,
    maxLat: -7.42,
    minLng: 110.18,
    maxLng: 110.26,
    citySuffix: "Kota Magelang, Jawa Tengah, Indonesia",
  },
  {
    region: "demak",
    minLat: -7.12,
    maxLat: -6.72,
    minLng: 110.46,
    maxLng: 110.85,
    citySuffix: "Kabupaten Demak, Jawa Tengah, Indonesia",
  },
  {
    region: "kendal",
    minLat: -7.23,
    maxLat: -6.86,
    minLng: 109.93,
    maxLng: 110.35,
    citySuffix: "Kabupaten Kendal, Jawa Tengah, Indonesia",
  },
  {
    region: "yogyakarta",
    minLat: -7.84,
    maxLat: -7.76,
    minLng: 110.34,
    maxLng: 110.41,
    citySuffix: "Kota Yogyakarta, DI Yogyakarta, Indonesia",
  },
  {
    region: "bantul",
    minLat: -8.03,
    maxLat: -7.78,
    minLng: 110.19,
    maxLng: 110.52,
    citySuffix: "Kabupaten Bantul, DI Yogyakarta, Indonesia",
  },
  {
    region: "denpasar",
    minLat: -8.76,
    maxLat: -8.59,
    minLng: 115.16,
    maxLng: 115.29,
    citySuffix: "Kota Denpasar, Bali, Indonesia",
  },
  {
    region: "indramayu",
    minLat: -6.68,
    maxLat: -6.22,
    minLng: 107.85,
    maxLng: 108.58,
    citySuffix: "Kabupaten Indramayu, Jawa Barat, Indonesia",
  },
  {
    region: "nganjuk",
    minLat: -7.84,
    maxLat: -7.32,
    minLng: 111.73,
    maxLng: 112.22,
    citySuffix: "Kabupaten Nganjuk, Jawa Timur, Indonesia",
  },
  {
    region: "bondowoso",
    minLat: -8.1,
    maxLat: -7.75,
    minLng: 113.68,
    maxLng: 114.22,
    citySuffix: "Kabupaten Bondowoso, Jawa Timur, Indonesia",
  },
  {
    region: "sampang",
    minLat: -7.27,
    maxLat: -6.88,
    minLng: 113.13,
    maxLng: 113.53,
    citySuffix: "Kabupaten Sampang, Jawa Timur, Indonesia",
  },
  {
    region: "bangkalan",
    minLat: -7.23,
    maxLat: -6.88,
    minLng: 112.68,
    maxLng: 113.14,
    citySuffix: "Kabupaten Bangkalan, Jawa Timur, Indonesia",
  },
  {
    region: "pemalang",
    minLat: -7.25,
    maxLat: -6.82,
    minLng: 109.25,
    maxLng: 109.63,
    citySuffix: "Kabupaten Pemalang, Jawa Tengah, Indonesia",
  },
  {
    region: "grobogan",
    minLat: -7.3,
    maxLat: -6.92,
    minLng: 110.52,
    maxLng: 111.27,
    citySuffix: "Kabupaten Grobogan, Jawa Tengah, Indonesia",
  },
  {
    region: "wonogiri",
    minLat: -8.22,
    maxLat: -7.72,
    minLng: 110.68,
    maxLng: 111.27,
    citySuffix: "Kabupaten Wonogiri, Jawa Tengah, Indonesia",
  },
  {
    region: "pekalongan-kab",
    minLat: -7.23,
    maxLat: -6.86,
    minLng: 109.48,
    maxLng: 109.78,
    citySuffix: "Kabupaten Pekalongan, Jawa Tengah, Indonesia",
  },
  {
    region: "banyumas",
    minLat: -7.64,
    maxLat: -7.24,
    minLng: 108.92,
    maxLng: 109.42,
    citySuffix: "Kabupaten Banyumas, Jawa Tengah, Indonesia",
  },
  {
    region: "kebumen",
    minLat: -7.85,
    maxLat: -7.45,
    minLng: 109.37,
    maxLng: 109.85,
    citySuffix: "Kabupaten Kebumen, Jawa Tengah, Indonesia",
  },
  {
    region: "pematangsiantar",
    minLat: 2.91,
    maxLat: 3.03,
    minLng: 99.02,
    maxLng: 99.12,
    citySuffix: "Kota Pematangsiantar, Sumatera Utara, Indonesia",
  },
  {
    region: "palembang",
    minLat: -3.12,
    maxLat: -2.84,
    minLng: 104.6,
    maxLng: 104.88,
    citySuffix: "Kota Palembang, Sumatera Selatan, Indonesia",
  },
  {
    region: "bukittinggi",
    minLat: -0.35,
    maxLat: -0.25,
    minLng: 100.32,
    maxLng: 100.42,
    citySuffix: "Kota Bukittinggi, Sumatera Barat, Indonesia",
  },
  {
    region: "padang",
    minLat: -1.1,
    maxLat: -0.72,
    minLng: 100.28,
    maxLng: 100.56,
    citySuffix: "Kota Padang, Sumatera Barat, Indonesia",
  },
  {
    region: "solok",
    minLat: -0.84,
    maxLat: -0.73,
    minLng: 100.6,
    maxLng: 100.7,
    citySuffix: "Kota Solok, Sumatera Barat, Indonesia",
  },
  {
    region: "padang-panjang",
    minLat: -0.5,
    maxLat: -0.43,
    minLng: 100.37,
    maxLng: 100.46,
    citySuffix: "Kota Padang Panjang, Sumatera Barat, Indonesia",
  },
  {
    region: "pesisir-selatan",
    minLat: -2.45,
    maxLat: -1.03,
    minLng: 100.38,
    maxLng: 101.35,
    citySuffix: "Kabupaten Pesisir Selatan, Sumatera Barat, Indonesia",
  },
  {
    region: "pekanbaru",
    minLat: 0.4,
    maxLat: 0.65,
    minLng: 101.32,
    maxLng: 101.6,
    citySuffix: "Kota Pekanbaru, Riau, Indonesia",
  },
  {
    region: "batam",
    minLat: 0.9,
    maxLat: 1.22,
    minLng: 103.88,
    maxLng: 104.22,
    citySuffix: "Kota Batam, Kepulauan Riau, Indonesia",
  },
  {
    region: "bandar-lampung",
    minLat: -5.5,
    maxLat: -5.33,
    minLng: 105.17,
    maxLng: 105.35,
    citySuffix: "Kota Bandar Lampung, Lampung, Indonesia",
  },
  {
    region: "metro",
    minLat: -5.18,
    maxLat: -5.04,
    minLng: 105.24,
    maxLng: 105.36,
    citySuffix: "Kota Metro, Lampung, Indonesia",
  },
  {
    region: "pringsewu",
    minLat: -5.52,
    maxLat: -5.18,
    minLng: 104.78,
    maxLng: 105.16,
    citySuffix: "Kabupaten Pringsewu, Lampung, Indonesia",
  },
  {
    region: "asahan",
    minLat: 2.52,
    maxLat: 3.22,
    minLng: 99.18,
    maxLng: 100.02,
    citySuffix: "Kabupaten Asahan, Sumatera Utara, Indonesia",
  },
  {
    region: "madiun",
    minLat: -7.68,
    maxLat: -7.58,
    minLng: 111.48,
    maxLng: 111.58,
    citySuffix: "Kota Madiun, Jawa Timur, Indonesia",
  },
  {
    region: "magetan",
    minLat: -7.82,
    maxLat: -7.5,
    minLng: 111.15,
    maxLng: 111.52,
    citySuffix: "Kabupaten Magetan, Jawa Timur, Indonesia",
  },
  {
    region: "tulungagung",
    minLat: -8.38,
    maxLat: -7.9,
    minLng: 111.72,
    maxLng: 112.16,
    citySuffix: "Kabupaten Tulungagung, Jawa Timur, Indonesia",
  },
  {
    region: "temanggung",
    minLat: -7.48,
    maxLat: -7.12,
    minLng: 109.95,
    maxLng: 110.35,
    citySuffix: "Kabupaten Temanggung, Jawa Tengah, Indonesia",
  },
  {
    region: "rembang",
    minLat: -6.95,
    maxLat: -6.62,
    minLng: 111.2,
    maxLng: 111.72,
    citySuffix: "Kabupaten Rembang, Jawa Tengah, Indonesia",
  },
  {
    region: "banda-aceh",
    minLat: 5.5,
    maxLat: 5.62,
    minLng: 95.26,
    maxLng: 95.4,
    citySuffix: "Kota Banda Aceh, Aceh, Indonesia",
  },
  {
    region: "aceh-tengah",
    minLat: 4.35,
    maxLat: 4.85,
    minLng: 96.55,
    maxLng: 97.25,
    citySuffix: "Kabupaten Aceh Tengah, Aceh, Indonesia",
  },
  {
    region: "jambi",
    minLat: -1.7,
    maxLat: -1.53,
    minLng: 103.52,
    maxLng: 103.69,
    citySuffix: "Kota Jambi, Jambi, Indonesia",
  },
  {
    region: "bengkulu",
    minLat: -3.93,
    maxLat: -3.72,
    minLng: 102.22,
    maxLng: 102.38,
    citySuffix: "Kota Bengkulu, Bengkulu, Indonesia",
  },
  {
    region: "bangka-belitung",
    minLat: -3.25,
    maxLat: -1.5,
    minLng: 105.1,
    maxLng: 108.6,
    citySuffix: "Kepulauan Bangka Belitung, Indonesia",
  },
  {
    region: "bbws-sumatera-8",
    minLat: -4.95,
    maxLat: -2.2,
    minLng: 102.35,
    maxLng: 105.6,
    citySuffix: "Sumatera Selatan & Bengkulu, Indonesia",
  },
  {
    region: "bws-sumatera-5",
    minLat: -1.15,
    maxLat: 0.55,
    minLng: 100.15,
    maxLng: 100.85,
    citySuffix: "Sumatera Barat, Indonesia",
  },
  {
    region: "banyuwangi",
    minLat: -8.78,
    maxLat: -7.85,
    minLng: 113.85,
    maxLng: 114.52,
    citySuffix: "Kabupaten Banyuwangi, Jawa Timur, Indonesia",
  },
  {
    region: "banten",
    minLat: -7.05,
    maxLat: -5.85,
    minLng: 105.1,
    maxLng: 106.75,
    citySuffix: "Provinsi Banten, Indonesia",
  },
  {
    region: "bbws-citarum",
    minLat: -7.25,
    maxLat: -6.05,
    minLng: 107.15,
    maxLng: 108.05,
    citySuffix: "Jawa Barat, Indonesia",
  },
  {
    region: "bbws-c3",
    minLat: -6.85,
    maxLat: -5.9,
    minLng: 105.55,
    maxLng: 106.55,
    citySuffix: "Provinsi Banten, Indonesia",
  },
];

const NOMINATIM_BASE =
  process.env.GEOCODING_NOMINATIM_URL?.trim() ||
  "https://nominatim.openstreetmap.org";
const NOMINATIM_USER_AGENT =
  process.env.GEOCODING_USER_AGENT?.trim() ||
  "clear-assistant-cctv-headless/1.0 (Indonesia CCTV lookup)";

const REVERSE_STOPWORDS = new Set([
  "jalan",
  "jl",
  "raya",
  "kota",
  "kabupaten",
  "kab",
  "kecamatan",
  "kec",
  "kelurahan",
  "kel",
  "desa",
  "provinsi",
  "jawa",
  "barat",
  "timur",
  "utara",
  "selatan",
  "tengah",
  "pusat",
  "banten",
  "dki",
  "daerah",
  "khusus",
  "ibukota",
  "indonesia",
  "rw",
  "rt",
  "no",
  "bogor",
  "jakarta",
  "bandung",
]);

export const detectRegionsForCoordinate = (
  lat: number,
  lng: number
): string[] => {
  return REGION_BOUNDS.filter(
    (b) =>
      lat >= b.minLat &&
      lat <= b.maxLat &&
      lng >= b.minLng &&
      lng <= b.maxLng
  ).map((b) => b.region);
};

export const getRegionBounds = (regionCode: string): RegionBounds | undefined => {
  return REGION_BOUNDS.find((b) => b.region === regionCode.toLowerCase());
};

/**
 * Cleans raw municipal CCTV camera names into geocoder-friendly Indonesian place queries.
 * Handles Jakarta prefixes (`JKP`, `JKB`, `JKS`, `JKT`, `JKU`, `POLDA`, `SATPOL PP`, `C02`, `(CCTV-01)`)
 * and Bogor abbreviations (`CCTV-`, `SURKEN` -> `Surya Kencana`, `OTISTA` -> `Otto Iskandardinata`, etc.).
 */
export const buildGeocodingQueryForCamera = (
  region: string,
  rawName: string
): string => {
  const r = region.toLowerCase();
  let cleaned = String(rawName || "")
    .replace(/\(CCTV[^)]*\)/gi, " ")
    .replace(/\bCCTV[-_\s]?\d*\b/gi, " ")
    .replace(/\bC\d{2,3}\b/gi, " ")
    .replace(/\b\d{3}\b/g, " ")
    .replace(/[_]+/g, " ")
    .replace(/\s*[-–—]\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (r === "jakarta") {
    let subCity = "Jakarta";
    if (/^JKP\b/i.test(cleaned)) subCity = "Jakarta Pusat";
    else if (/^JKB\b/i.test(cleaned)) subCity = "Jakarta Barat";
    else if (/^JKS\b/i.test(cleaned)) subCity = "Jakarta Selatan";
    else if (/^JKT\b/i.test(cleaned)) subCity = "Jakarta Timur";
    else if (/^JKU\b/i.test(cleaned)) subCity = "Jakarta Utara";

    cleaned = cleaned
      .replace(/^(JKP|JKB|JKS|JKT|JKU)\b/i, " ")
      .replace(
        /\b(POLDA|POLRI|SATPOL\s*PP|SATPOLPP|DISHUB|DBM|DISGULKARMAT|BAKESBANGPOL|JPO|SIMPANG)\b/gi,
        " "
      )
      .replace(/\bFLYOVER\s+LADOKGI\b/gi, "Ladokgi Bendungan Hilir")
      .replace(/\bLETJEN\.?\s*S\.?\s*PARMAN\b/gi, "S. Parman")
      .replace(/\bJL\.?\s*/gi, "Jalan ")
      .replace(/\bJEND\.?(?!\w)\s*/gi, "Jenderal ")
      .replace(/\bMH\.?(?!\w)\s*/gi, "M.H. ")
      .replace(/\bKH\.?(?!\w)\s*/gi, "")
      .replace(/\bJalan\s+Jalan\b/gi, "Jalan")
      .replace(/\b\d+\b/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    if (!cleaned) return "";
    return `${cleaned}, ${subCity}, DKI Jakarta, Indonesia`;
  }

  if (r === "bogor") {
    cleaned = cleaned
      .replace(/\bARAH\b.*$/i, " ")
      .replace(/\b(BELAKANG|DEPAN|SEBELUM|SESUDAH)\b/gi, " ")
      .replace(
        /\b(SIMPANG|SP\.?|PEREMPATAN|PERTIGAAN|PERTIGA|KELUAR|MASUK|PINTU|UTAMA|BUNDERAN)\b/gi,
        " "
      )
      .replace(/\bK\s*PTZ\b/gi, " ")
      .replace(/\bPTZ\b/gi, " ")
      .replace(/^K\s+/i, "")
      .replace(/\bDEPOM\b/gi, "Denpom")
      .replace(/\bDENPOM\b/gi, "Denpom III/1 Bogor")
      .replace(/\bSEKETENG\s+SURKEN\b/gi, "Jalan Surya Kencana")
      .replace(/\bLAWANG\s+SEKETENG\b/gi, "Jalan Surya Kencana")
      .replace(/\bPEDATI\s+SURKEN\b/gi, "Jalan Pedati")
      .replace(/\bPEDATI\s+LAWANG\b/gi, "Jalan Pedati")
      .replace(/\bSEKETENG\s+GUDANG\b/gi, "Jalan Gudang")
      .replace(/\bSURKEN\b/gi, "Jalan Surya Kencana")
      .replace(/\bOTISTA\b/gi, "Jalan Otto Iskandardinata")
      .replace(/\bJUANDA\b.*$/i, "Jalan Juanda")
      .replace(/\bBTM\b/gi, "Bogor Trade Mall")
      .replace(/\bSBJ\b/gi, "Semplak")
      .replace(/\bBUBULAK\b/gi, "Terminal Bubulak")
      .replace(/\bPAJAJARAN\b/gi, "Jalan Pajajaran")
      .replace(/\bSHOLIS\b/gi, "Jalan Sholeh Iskandar")
      .replace(/\bBORR\b/gi, "Bogor Outer Ring Road")
      .replace(/\bKOMINFO\b/gi, "Balaikota Bogor")
      .replace(/\bALUN\s+ALUN\b/gi, "Alun-Alun Kota Bogor")
      .replace(/\bKOL\.?\s*AHMAD\s+SYAM\b/gi, "Jalan Kolonel Ahmad Syam")
      .replace(/\bA\.?\s*YANI\b.*$/i, "Jalan Ahmad Yani")
      .replace(/\bJL\.?\s*BARU\b.*$/i, "Jalan Sholeh Iskandar")
      .replace(/\bJALAN\s*BARU\b.*$/i, "Jalan Sholeh Iskandar")
      .replace(/\bTOL\s+KAYUMANIS\b/gi, "Kayumanis")
      .replace(/\bEKALOKASARI\b/gi, "Lippo Plaza Ekalokasari")
      .replace(/\bPOMAD\b/gi, "Ciparigi")
      .replace(/\bJL\.?\s*/gi, "Jalan ")
      .replace(/\bJalan\s+Jalan\b/gi, "Jalan")
      .replace(/\b(\d+\s*)?(I|II|III|IV|F|P|K)\s*$/gi, " ")
      .replace(/\b\d+\s*$/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    if (!cleaned || cleaned.length < 3) return "";
    return `${cleaned}, Kota Bogor, Jawa Barat, Indonesia`;
  }

  const bounds = getRegionBounds(r);
  return `${cleaned}, ${bounds?.citySuffix || "Indonesia"}`;
};

class GeocodingService {
  private readonly forwardCache = new LRUCache<
    string,
    { value: GeocodeResult | null }
  >({
    max: 500,
    ttl: 24 * 60 * 60 * 1000,
  });

  private readonly reverseCache = new LRUCache<
    string,
    { value: ReverseGeocodeResult | null }
  >({
    max: 500,
    ttl: 24 * 60 * 60 * 1000,
  });

  private cachedOverrides: CoordinateOverrideMap | null = null;
  private cachedOverridesMtimeMs = 0;

  public getOverrideFilePath(): string {
    return path.join(getCacheDirectory(), "coords-override.json");
  }

  public loadCoordOverrides(): CoordinateOverrideMap {
    const filePath = this.getOverrideFilePath();
    try {
      const stat = fs.statSync(filePath);
      if (this.cachedOverrides && stat.mtimeMs === this.cachedOverridesMtimeMs) {
        return this.cachedOverrides;
      }
      const raw = fs.readFileSync(filePath, "utf8");
      const parsed = JSON.parse(raw) as CoordinateOverrideMap;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        this.cachedOverrides = parsed;
        this.cachedOverridesMtimeMs = stat.mtimeMs;
        return parsed;
      }
    } catch {
      // File may not exist yet — safe to return empty map
    }
    this.cachedOverrides = {};
    return this.cachedOverrides;
  }

  public async saveCoordOverrides(overrides: CoordinateOverrideMap): Promise<void> {
    const cacheDir = getCacheDirectory();
    await fsPromises.mkdir(cacheDir, { recursive: true });
    const filePath = this.getOverrideFilePath();
    const tmpPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    await fsPromises.writeFile(tmpPath, JSON.stringify(overrides, null, 2), "utf8");
    await fsPromises.rename(tmpPath, filePath);
    this.cachedOverrides = overrides;
    try {
      this.cachedOverridesMtimeMs = fs.statSync(filePath).mtimeMs;
    } catch {
      this.cachedOverridesMtimeMs = Date.now();
    }
  }

  public applyCoordOverride(
    camera: CctvCamera,
    overrides?: CoordinateOverrideMap
  ): { camera: CctvCamera; source: "upstream" | "enriched" | "none" } {
    if (camera.lat !== null && camera.lng !== null) {
      return { camera, source: "upstream" };
    }
    const map = overrides ?? this.loadCoordOverrides();
    const key = `${camera.region.toLowerCase()}:${camera.id}`;
    const entry = map[key];
    if (entry && Number.isFinite(entry.lat) && Number.isFinite(entry.lng)) {
      return {
        camera: {
          ...camera,
          lat: entry.lat,
          lng: entry.lng,
        },
        source: "enriched",
      };
    }
    return { camera, source: "none" };
  }

  public async geocodeText(
    query: string,
    regionHint?: string
  ): Promise<GeocodeResult | null> {
    const clean = String(query || "").trim();
    if (!clean) return null;

    const bounds = regionHint ? getRegionBounds(regionHint) : undefined;
    const fullQuery =
      bounds && !clean.toLowerCase().includes(regionHint!.toLowerCase())
        ? `${clean}, ${bounds.citySuffix}`
        : /indonesia/i.test(clean)
          ? clean
          : `${clean}, Indonesia`;

    const cacheKey = fullQuery.toLowerCase();
    const cachedForward = this.forwardCache.get(cacheKey);
    if (cachedForward) {
      return cachedForward.value;
    }

    try {
      const params: Record<string, string | number> = {
        q: fullQuery,
        format: "jsonv2",
        addressdetails: 1,
        countrycodes: "id",
        limit: 1,
      };
      if (bounds) {
        params.viewbox = `${bounds.minLng},${bounds.maxLat},${bounds.maxLng},${bounds.minLat}`;
        params.bounded = 1;
      }

      const res = await axios.get(`${NOMINATIM_BASE}/search`, {
        params,
        timeout: Math.min(getSettings().upstream.requestTimeoutMs, 10_000),
        headers: {
          "User-Agent": NOMINATIM_USER_AGENT,
          "Accept-Language": "id,en",
        },
      });

      const first = Array.isArray(res.data) ? res.data[0] : null;
      if (!first) {
        // Retry once without strict viewbox bounding if bounded search returned empty
        if (bounds) {
          const fallbackRes = await axios.get(`${NOMINATIM_BASE}/search`, {
            params: {
              q: fullQuery,
              format: "jsonv2",
              addressdetails: 1,
              countrycodes: "id",
              limit: 1,
            },
            timeout: Math.min(getSettings().upstream.requestTimeoutMs, 10_000),
            headers: {
              "User-Agent": NOMINATIM_USER_AGENT,
              "Accept-Language": "id,en",
            },
          });
          const fallbackFirst = Array.isArray(fallbackRes.data)
            ? fallbackRes.data[0]
            : null;
          if (fallbackFirst) {
            const parsed = this.parseNominatimHit(fallbackFirst);
            if (parsed) {
              this.forwardCache.set(cacheKey, { value: parsed });
              return parsed;
            }
          }
        }
        this.forwardCache.set(cacheKey, { value: null });
        return null;
      }

      const parsed = this.parseNominatimHit(first);
      this.forwardCache.set(cacheKey, { value: parsed });
      return parsed;
    } catch (err) {
      console.warn(
        `[Geocoding] Forward geocode failed for "${fullQuery}":`,
        err instanceof Error ? err.message : err
      );
      return null;
    }
  }

  public async reverseGeocode(
    lat: number,
    lng: number
  ): Promise<ReverseGeocodeResult | null> {
    const cacheKey = `${lat.toFixed(4)},${lng.toFixed(4)}`;
    const cachedReverse = this.reverseCache.get(cacheKey);
    if (cachedReverse) {
      return cachedReverse.value;
    }

    try {
      const res = await axios.get(`${NOMINATIM_BASE}/reverse`, {
        params: {
          lat,
          lon: lng,
          format: "jsonv2",
          addressdetails: 1,
          zoom: 16,
        },
        timeout: Math.min(getSettings().upstream.requestTimeoutMs, 10_000),
        headers: {
          "User-Agent": NOMINATIM_USER_AGENT,
          "Accept-Language": "id,en",
        },
      });

      const data = res.data as Record<string, any> | null;
      if (!data || data.error) {
        this.reverseCache.set(cacheKey, { value: null });
        return null;
      }

      const addr = (data.address ?? {}) as Record<string, string | undefined>;
      const road = addr.road || addr.pedestrian || addr.footway;
      const suburb = addr.suburb || addr.neighbourhood || addr.quarter;
      const village = addr.village || addr.hamlet;
      const cityDistrict = addr.city_district || addr.municipality;
      const city = addr.city || addr.town;
      const county = addr.county;
      const state = addr.state;

      const rawParts = [road, suburb, village, cityDistrict, city, county]
        .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
        .join(" ");

      const tokens = Array.from(
        new Set(
          rawParts
            .toLowerCase()
            .replace(/[^a-z0-9\s]/g, " ")
            .split(/\s+/)
            .filter((t) => t.length >= 3 && !REVERSE_STOPWORDS.has(t))
        )
      );

      const parsed: ReverseGeocodeResult = {
        displayName: String(data.display_name || rawParts || cacheKey),
        road,
        suburb,
        village,
        cityDistrict,
        city,
        county,
        state,
        tokens,
      };
      this.reverseCache.set(cacheKey, { value: parsed });
      return parsed;
    } catch (err) {
      console.warn(
        `[Geocoding] Reverse geocode failed for ${cacheKey}:`,
        err instanceof Error ? err.message : err
      );
      return null;
    }
  }

  private parseNominatimHit(hit: Record<string, any>): GeocodeResult | null {
    const lat = Number(hit.lat);
    const lng = Number(hit.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    const addr = (hit.address ?? {}) as Record<string, string | undefined>;
    return {
      lat,
      lng,
      displayName: String(hit.display_name || ""),
      city: addr.city || addr.town || addr.county || addr.state,
      road: addr.road,
      suburb: addr.suburb || addr.village || addr.city_district,
    };
  }
}

export default new GeocodingService();
