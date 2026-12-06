import { TrenggalekCameraSeed } from "./trenggalek.types";

export const TRENGGALEK_REGION_CODE = "trenggalek";
export const TRENGGALEK_REGION_NAME = "Kabupaten Trenggalek";
export const TRENGGALEK_SOURCE_PAGE_URL =
  "https://tgxportal.trenggalekkab.go.id/cctv";
export const TRENGGALEK_ORIGIN_URL = "https://tgxportal.trenggalekkab.go.id";
export const TRENGGALEK_STREAM_BASE_URL =
  "https://stream.trenggalekkab.go.id/live";

const DEFAULT_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export const TRENGGALEK_STREAM_HEADERS: Record<string, string> = {
  Referer: TRENGGALEK_SOURCE_PAGE_URL,
  Origin: TRENGGALEK_ORIGIN_URL,
  "User-Agent": DEFAULT_USER_AGENT,
};

/**
 * Verified open Wowza HLS camera endpoints hosted on stream.trenggalekkab.go.id
 * (published on tgxportal.trenggalekkab.go.id/cctv).
 */
export const TRENGGALEK_CAMERA_SEEDS: TrenggalekCameraSeed[] = [
  { id: "cctv8_alon2_selatan", name: "RKPD", smilSlug: "cctv8_alon2_selatan" },
  { id: "cctv2_pendopo", name: "Pendopo", smilSlug: "cctv2_pendopo" },
  { id: "cctv5_pasar_sore", name: "Pasar Sore", smilSlug: "cctv5_pasar_sore" },
  { id: "cctv6_ptsp", name: "Dinas PTSP", smilSlug: "cctv6_ptsp" },
  { id: "cctv7_masjid_agung", name: "Masjid Agung", smilSlug: "cctv7_masjid_agung" },
  {
    id: "cctv12_taman_brawijaya",
    name: "Tugu Brawijaya",
    smilSlug: "cctv12_taman_brawijaya",
  },
  { id: "cctv10_pasar_pon", name: "Pasar Pon", smilSlug: "cctv10_pasar_pon" },
  {
    id: "cctv11_alon2_utara",
    name: "Alun-Alun (Utara)",
    smilSlug: "cctv11_alon2_utara",
  },
  {
    id: "cctv1_alon2_selatan_timur",
    name: "Alun-Alun (Selatan 2)",
    smilSlug: "cctv1_alon2_selatan_timur",
  },
  {
    id: "cctv9_alon2_selatan_barat",
    name: "Alun-Alun (Selatan 1)",
    smilSlug: "cctv9_alon2_selatan_barat",
  },
  {
    id: "cctv14_kecamatan_panggul",
    name: "Taman Balai Kota Panggul",
    smilSlug: "cctv14_kecamatan_panggul",
  },
  {
    id: "cctv15_jembatan_tamanan",
    name: "Jembatan Tamanan",
    smilSlug: "cctv15_jembatan_tamanan",
  },
  {
    id: "cctv16_jembatan_ngasinan_timur",
    name: "Jembatan Ngasinan (Timur)",
    smilSlug: "cctv16_jembatan_ngasinan_timur",
  },
  {
    id: "cctv17_jembatan_ngasinan_barat",
    name: "Jembatan Ngasinan (Barat)",
    smilSlug: "cctv17_jembatan_ngasinan_barat",
  },
  {
    id: "cctv18_sungai_temon",
    name: "Sungai Temon",
    smilSlug: "cctv18_sungai_temon",
  },
  {
    id: "cctv19_ngadirenggo",
    name: "Jembatan Ngadirenggo",
    smilSlug: "cctv19_ngadirenggo",
  },
  {
    id: "cctv20_dermosari_tugu",
    name: "Jalan Ponorogo Tugu",
    smilSlug: "cctv20_dermosari_tugu",
  },
  {
    id: "cctv21_panggul_pertigaan_jogja",
    name: "Pertigaan Panggul",
    smilSlug: "cctv21_panggul_pertigaan_jogja",
  },
  {
    id: "cctv22_jalan_raya_munjungan",
    name: "KORAMIL Munjungan",
    smilSlug: "cctv22_jalan_raya_munjungan",
  },
];
