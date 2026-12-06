import {
  CctvCamera,
  CctvCameraWithDistance,
  ClipOptions,
  FindCamerasOptions,
  FindNearestCamerasOptions,
  MediaCaptureOutput,
  RegionInfo,
  ScreenshotOptions,
  UnifiedCameraMatch,
  UnifiedClipOptions,
  UnifiedMatchStrategy,
  UnifiedNearestOptions,
  UnifiedSearchOptions,
  UnifiedSnapshotOptions,
} from "@dataTypes/cctv.types";
import { BadGatewayError, BadRequestError, NotFoundError } from "@utils/errors";
import { haversineDistanceKm } from "@utils/helpers";
import {
  getRegionProvider,
  listAllRegionProviders,
  listRegionProviders,
  resolveRegionProviders,
} from "@services/regions/registry";
import geocodingService, {
  CoordinateOverrideMap,
  detectRegionsForCoordinate,
  GeocodeResult,
} from "@services/geo/Geocoding.service";
import { IRegionProvider } from "@services/regions/base/RegionProvider.interface";

export interface PaginatedCamerasResult {
  results: CctvCamera[];
  total: number;
}

export interface CameraCaptureResult {
  camera: CctvCamera;
  capture: MediaCaptureOutput;
}

export interface UnifiedSearchResult {
  results: UnifiedCameraMatch[];
  total: number;
  matchStrategy: UnifiedMatchStrategy;
  detectedRegions: string[];
  resolvedLocation?: GeocodeResult;
  resolvedAddress?: string;
  failedRegions?: Array<{ region: string; error: string }>;
}

export interface UnifiedNearestResult {
  results: UnifiedCameraMatch[];
  matchStrategy: UnifiedMatchStrategy;
  detectedRegions: string[];
  resolvedAddress?: string;
  failedRegions?: Array<{ region: string; error: string }>;
}

export interface UnifiedSnapshotAttemptFailure {
  region: string;
  cameraId: string;
  cameraName: string;
  error: string;
}

export interface UnifiedSnapshotResult {
  camera: UnifiedCameraMatch;
  capture: MediaCaptureOutput;
  matchStrategy: UnifiedMatchStrategy;
  resolvedLocation?: GeocodeResult;
  resolvedAddress?: string;
  candidates: Array<Omit<UnifiedCameraMatch, "raw">>;
  failedAttempts: UnifiedSnapshotAttemptFailure[];
}

interface RegionHintRule {
  phrase: string;
  primary: string[];
  secondary?: string[];
  /** If true, keep this token in locationTokens (e.g. district names like lembang, jatinangor) */
  keepAsLocationToken?: boolean;
}

const REGION_HINT_RULES: RegionHintRule[] = [
  // Multi-word rules first (longest match priority)
  { phrase: "kabupaten aceh tengah", primary: ["aceh-tengah"] },
  { phrase: "kab aceh tengah", primary: ["aceh-tengah"] },
  { phrase: "aceh tengah", primary: ["aceh-tengah"] },
  { phrase: "laut tawar", primary: ["aceh-tengah"], keepAsLocationToken: true },
  { phrase: "paya ilang", primary: ["aceh-tengah"], keepAsLocationToken: true },
  { phrase: "kabupaten asahan", primary: ["asahan"] },
  { phrase: "kab asahan", primary: ["asahan"] },
  { phrase: "kota banda aceh", primary: ["banda-aceh"] },
  { phrase: "banda aceh", primary: ["banda-aceh"] },
  { phrase: "ulee lheue", primary: ["banda-aceh"], keepAsLocationToken: true },
  { phrase: "kuta alam", primary: ["banda-aceh"], keepAsLocationToken: true },
  { phrase: "kota bandar lampung", primary: ["bandar-lampung"] },
  { phrase: "bandar lampung", primary: ["bandar-lampung"] },
  { phrase: "tanjung karang", primary: ["bandar-lampung"], keepAsLocationToken: true },
  { phrase: "teluk betung", primary: ["bandar-lampung"], keepAsLocationToken: true },
  { phrase: "way halim", primary: ["bandar-lampung"], keepAsLocationToken: true },
  { phrase: "kabupaten bandung barat", primary: ["bandung-barat"] },
  { phrase: "kab bandung barat", primary: ["bandung-barat"] },
  { phrase: "bandung barat", primary: ["bandung-barat"] },
  { phrase: "kabupaten bandung", primary: ["bandung-kab"] },
  { phrase: "kab bandung", primary: ["bandung-kab"] },
  { phrase: "kota bandung", primary: ["bandung"] },
  { phrase: "kepulauan bangka belitung", primary: ["bangka-belitung"] },
  { phrase: "bangka belitung", primary: ["bangka-belitung"] },
  { phrase: "kota pangkalpinang", primary: ["bangka-belitung"] },
  { phrase: "kabupaten bangka", primary: ["bangka-belitung"] },
  { phrase: "bangka barat", primary: ["bangka-belitung"] },
  { phrase: "bangka tengah", primary: ["bangka-belitung"] },
  { phrase: "bangka selatan", primary: ["bangka-belitung"] },
  { phrase: "bws babel", primary: ["bangka-belitung"] },
  { phrase: "kabupaten bangkalan", primary: ["bangkalan"] },
  { phrase: "kab bangkalan", primary: ["bangkalan"] },
  { phrase: "provinsi banten", primary: ["banten"] },
  { phrase: "kota serang", primary: ["banten"] },
  { phrase: "kabupaten serang", primary: ["banten"] },
  { phrase: "kabupaten lebak", primary: ["banten"] },
  { phrase: "pal lima", primary: ["banten"], keepAsLocationToken: true },
  { phrase: "kabupaten bantul", primary: ["bantul"] },
  { phrase: "kab bantul", primary: ["bantul"] },
  { phrase: "kabupaten banyumas", primary: ["banyumas"] },
  { phrase: "kab banyumas", primary: ["banyumas"] },
  { phrase: "kabupaten banyuwangi", primary: ["banyuwangi"] },
  { phrase: "kab banyuwangi", primary: ["banyuwangi"] },
  { phrase: "pelabuhan ketapang", primary: ["banyuwangi"], keepAsLocationToken: true },
  { phrase: "kota batam", primary: ["batam"] },
  { phrase: "batam center", primary: ["batam"], keepAsLocationToken: true },
  { phrase: "engku putri", primary: ["batam"], keepAsLocationToken: true },
  { phrase: "bbws c3", primary: ["bbws-c3"] },
  { phrase: "kabupaten pandeglang", primary: ["bbws-c3"] },
  { phrase: "bendung pamarayan", primary: ["bbws-c3"], keepAsLocationToken: true },
  { phrase: "bojong manik", primary: ["bbws-c3"], keepAsLocationToken: true },
  { phrase: "jembatan cimake", primary: ["bbws-c3"], keepAsLocationToken: true },
  { phrase: "bbws citarum", primary: ["bbws-citarum"] },
  { phrase: "ffws citarum", primary: ["bbws-citarum"] },
  { phrase: "kabupaten subang", primary: ["bbws-citarum"] },
  { phrase: "kab subang", primary: ["bbws-citarum"] },
  { phrase: "bbws sumatera 8", primary: ["bbws-sumatera-8"] },
  { phrase: "bbws sumatera viii", primary: ["bbws-sumatera-8"] },
  { phrase: "kabupaten kepahiang", primary: ["bbws-sumatera-8"] },
  { phrase: "kabupaten empat lawang", primary: ["bbws-sumatera-8"] },
  { phrase: "empat lawang", primary: ["bbws-sumatera-8"], keepAsLocationToken: true },
  { phrase: "oku selatan", primary: ["bbws-sumatera-8"], keepAsLocationToken: true },
  { phrase: "musi rawas utara", primary: ["bbws-sumatera-8"], keepAsLocationToken: true },
  { phrase: "sungai musi", primary: ["bbws-sumatera-8"], keepAsLocationToken: true },
  { phrase: "das musi", primary: ["bbws-sumatera-8"], keepAsLocationToken: true },
  { phrase: "sungai komering", primary: ["bbws-sumatera-8"], keepAsLocationToken: true },
  { phrase: "sungai padang", primary: ["bbws-sumatera-8"], keepAsLocationToken: true },
  { phrase: "muara tiku", primary: ["bbws-sumatera-8"], keepAsLocationToken: true },
  { phrase: "buluh cawang", primary: ["bbws-sumatera-8"], keepAsLocationToken: true },
  { phrase: "kota bekasi", primary: ["bekasi"] },
  { phrase: "kota bengkulu", primary: ["bengkulu"] },
  { phrase: "pantai panjang", primary: ["bengkulu"], keepAsLocationToken: true },
  { phrase: "bina marga", primary: ["binamarga-nontol"] },
  { phrase: "jalan nasional", primary: ["binamarga-nontol"] },
  { phrase: "kota bogor", primary: ["bogor"] },
  { phrase: "kabupaten bondowoso", primary: ["bondowoso"] },
  { phrase: "kab bondowoso", primary: ["bondowoso"] },
  { phrase: "kabupaten boyolali", primary: ["boyolali"] },
  { phrase: "kab boyolali", primary: ["boyolali"] },
  { phrase: "jalan tol", primary: ["bpjt-tol"] },
  { phrase: "trans sumatera", primary: ["bpjt-tol"] },
  { phrase: "trans jawa", primary: ["bpjt-tol"] },
  { phrase: "kota bukittinggi", primary: ["bukittinggi"] },
  { phrase: "bukit tinggi", primary: ["bukittinggi"] },
  { phrase: "jam gadang", primary: ["bukittinggi"], keepAsLocationToken: true },
  { phrase: "bws sumatera 5", primary: ["bws-sumatera-5"] },
  { phrase: "bws sumatera v", primary: ["bws-sumatera-5"] },
  { phrase: "kabupaten padang pariaman", primary: ["bws-sumatera-5"] },
  { phrase: "kab padang pariaman", primary: ["bws-sumatera-5"] },
  { phrase: "padang pariaman", primary: ["bws-sumatera-5"] },
  { phrase: "batang anai", primary: ["bws-sumatera-5"], keepAsLocationToken: true },
  { phrase: "air dingin", primary: ["bws-sumatera-5"], keepAsLocationToken: true },
  { phrase: "batang kuranji", primary: ["bws-sumatera-5"], keepAsLocationToken: true },
  { phrase: "kabupaten ciamis", primary: ["ciamis"] },
  { phrase: "kab ciamis", primary: ["ciamis"] },
  { phrase: "kabupaten cianjur", primary: ["cianjur"] },
  { phrase: "kab cianjur", primary: ["cianjur"] },
  { phrase: "kota cimahi", primary: ["cimahi"] },
  { phrase: "kota cirebon", primary: ["cirebon"] },
  { phrase: "kabupaten demak", primary: ["demak"] },
  { phrase: "kab demak", primary: ["demak"] },
  { phrase: "kota denpasar", primary: ["denpasar"] },
  { phrase: "kabupaten garut", primary: ["garut"] },
  { phrase: "kab garut", primary: ["garut"] },
  { phrase: "kabupaten gresik", primary: ["gresik"] },
  { phrase: "kab gresik", primary: ["gresik"] },
  { phrase: "kabupaten grobogan", primary: ["grobogan"] },
  { phrase: "kab grobogan", primary: ["grobogan"] },
  { phrase: "kabupaten indramayu", primary: ["indramayu"] },
  { phrase: "kab indramayu", primary: ["indramayu"] },
  { phrase: "dki jakarta", primary: ["jakarta"] },
  { phrase: "jakarta pusat", primary: ["jakarta"] },
  { phrase: "jakarta barat", primary: ["jakarta"] },
  { phrase: "jakarta selatan", primary: ["jakarta"] },
  { phrase: "jakarta timur", primary: ["jakarta"] },
  { phrase: "jakarta utara", primary: ["jakarta"] },
  { phrase: "kota jambi", primary: ["jambi"] },
  { phrase: "tugu keris", primary: ["jambi"], keepAsLocationToken: true },
  { phrase: "simpang bi", primary: ["jambi"], keepAsLocationToken: true },
  { phrase: "kabupaten jepara", primary: ["jepara"] },
  { phrase: "kab jepara", primary: ["jepara"] },
  { phrase: "kabupaten jombang", primary: ["jombang"] },
  { phrase: "kab jombang", primary: ["jombang"] },
  { phrase: "kabupaten karanganyar", primary: ["karanganyar"] },
  { phrase: "kab karanganyar", primary: ["karanganyar"] },
  { phrase: "kabupaten kebumen", primary: ["kebumen"] },
  { phrase: "kab kebumen", primary: ["kebumen"] },
  { phrase: "kota kediri", primary: ["kediri"] },
  { phrase: "kabupaten kendal", primary: ["kendal"] },
  { phrase: "kab kendal", primary: ["kendal"] },
  { phrase: "kabupaten klaten", primary: ["klaten"] },
  { phrase: "kab klaten", primary: ["klaten"] },
  { phrase: "kabupaten kuningan", primary: ["kuningan"] },
  { phrase: "kab kuningan", primary: ["kuningan"] },
  { phrase: "kota madiun", primary: ["madiun"] },
  { phrase: "kota magelang", primary: ["magelang"] },
  { phrase: "kabupaten magetan", primary: ["magetan"] },
  { phrase: "kab magetan", primary: ["magetan"] },
  { phrase: "kota malang", primary: ["malang"] },
  { phrase: "kota metro", primary: ["metro"] },
  { phrase: "metro lampung", primary: ["metro"] },
  { phrase: "kabupaten mojokerto", primary: ["mojokerto-kab"] },
  { phrase: "kab mojokerto", primary: ["mojokerto-kab"] },
  { phrase: "kabupaten nganjuk", primary: ["nganjuk"] },
  { phrase: "kab nganjuk", primary: ["nganjuk"] },
  { phrase: "kota padang panjang", primary: ["padang-panjang"] },
  { phrase: "padang panjang", primary: ["padang-panjang"] },
  { phrase: "kota padang", primary: ["padang"] },
  { phrase: "kota palembang", primary: ["palembang"] },
  { phrase: "kota pekalongan", primary: ["pekalongan"] },
  { phrase: "kabupaten pekalongan", primary: ["pekalongan-kab"] },
  { phrase: "kab pekalongan", primary: ["pekalongan-kab"] },
  { phrase: "kota pekanbaru", primary: ["pekanbaru"] },
  { phrase: "pekan baru", primary: ["pekanbaru"] },
  { phrase: "kabupaten pemalang", primary: ["pemalang"] },
  { phrase: "kab pemalang", primary: ["pemalang"] },
  { phrase: "kota pematangsiantar", primary: ["pematangsiantar"] },
  { phrase: "pematang siantar", primary: ["pematangsiantar"] },
  { phrase: "kota siantar", primary: ["pematangsiantar"] },
  { phrase: "kabupaten pesisir selatan", primary: ["pesisir-selatan"] },
  { phrase: "kab pesisir selatan", primary: ["pesisir-selatan"] },
  { phrase: "pesisir selatan", primary: ["pesisir-selatan"] },
  { phrase: "kabupaten ponorogo", primary: ["ponorogo"] },
  { phrase: "kab ponorogo", primary: ["ponorogo"] },
  { phrase: "kabupaten pringsewu", primary: ["pringsewu"] },
  { phrase: "kab pringsewu", primary: ["pringsewu"] },
  { phrase: "kabupaten purworejo", primary: ["purworejo"] },
  { phrase: "kab purworejo", primary: ["purworejo"] },
  { phrase: "kabupaten rembang", primary: ["rembang"] },
  { phrase: "kab rembang", primary: ["rembang"] },
  { phrase: "kota salatiga", primary: ["salatiga"] },
  { phrase: "kabupaten sampang", primary: ["sampang"] },
  { phrase: "kab sampang", primary: ["sampang"] },
  { phrase: "kota semarang", primary: ["semarang"] },
  { phrase: "kabupaten situbondo", primary: ["situbondo"] },
  { phrase: "kab situbondo", primary: ["situbondo"] },
  { phrase: "kota solok", primary: ["solok"] },
  { phrase: "kabupaten sumedang", primary: ["sumedang"] },
  { phrase: "kab sumedang", primary: ["sumedang"] },
  { phrase: "kota surakarta", primary: ["surakarta"] },
  { phrase: "kota solo", primary: ["surakarta"] },
  { phrase: "kabupaten sukabumi", primary: ["sukabumi-kab"] },
  { phrase: "kab sukabumi", primary: ["sukabumi-kab"] },
  { phrase: "kabupaten sukoharjo", primary: ["sukoharjo"] },
  { phrase: "kab sukoharjo", primary: ["sukoharjo"] },
  { phrase: "solo baru", primary: ["sukoharjo"], keepAsLocationToken: true },
  { phrase: "kota tangerang", primary: ["tangerang"] },
  { phrase: "kabupaten tangerang", primary: ["tangerang-kab"] },
  { phrase: "kab tangerang", primary: ["tangerang-kab"] },
  { phrase: "kota tasikmalaya", primary: ["tasikmalaya"] },
  { phrase: "kabupaten tasikmalaya", primary: ["tasikmalaya-kab"] },
  { phrase: "kab tasikmalaya", primary: ["tasikmalaya-kab"] },
  { phrase: "tasik kab", primary: ["tasikmalaya-kab"] },
  { phrase: "kabupaten temanggung", primary: ["temanggung"] },
  { phrase: "kab temanggung", primary: ["temanggung"] },
  { phrase: "kabupaten trenggalek", primary: ["trenggalek"] },
  { phrase: "kab trenggalek", primary: ["trenggalek"] },
  { phrase: "kabupaten tuban", primary: ["tuban"] },
  { phrase: "kab tuban", primary: ["tuban"] },
  { phrase: "kabupaten tulungagung", primary: ["tulungagung"] },
  { phrase: "kab tulungagung", primary: ["tulungagung"] },
  { phrase: "kabupaten wonogiri", primary: ["wonogiri"] },
  { phrase: "kab wonogiri", primary: ["wonogiri"] },
  { phrase: "kabupaten wonosobo", primary: ["wonosobo"] },
  { phrase: "kab wonosobo", primary: ["wonosobo"] },
  { phrase: "kota yogyakarta", primary: ["yogyakarta"] },
  { phrase: "kota jogja", primary: ["yogyakarta"] },
  { phrase: "tugu jogja", primary: ["yogyakarta"], keepAsLocationToken: true },
  // Single-word city / regency names
  { phrase: "acehtengah", primary: ["aceh-tengah"] },
  { phrase: "takengon", primary: ["aceh-tengah"] },
  { phrase: "pematang", primary: ["aceh-tengah"] },
  { phrase: "gayo", primary: ["aceh-tengah"], keepAsLocationToken: true },
  { phrase: "asahan", primary: ["asahan"] },
  { phrase: "kisaran", primary: ["asahan"], keepAsLocationToken: true },
  { phrase: "bandaaceh", primary: ["banda-aceh"] },
  { phrase: "bna", primary: ["banda-aceh"] },
  { phrase: "btj", primary: ["banda-aceh"] },
  { phrase: "baiturrahman", primary: ["banda-aceh"], keepAsLocationToken: true },
  { phrase: "beurawe", primary: ["banda-aceh"], keepAsLocationToken: true },
  { phrase: "peunayong", primary: ["banda-aceh"], keepAsLocationToken: true },
  { phrase: "lampineung", primary: ["banda-aceh"], keepAsLocationToken: true },
  { phrase: "bustanussalatin", primary: ["banda-aceh"], keepAsLocationToken: true },
  { phrase: "bandarlampung", primary: ["bandar-lampung"] },
  { phrase: "bdl", primary: ["bandar-lampung"] },
  { phrase: "tanjungkarang", primary: ["bandar-lampung"], keepAsLocationToken: true },
  { phrase: "kedaton", primary: ["bandar-lampung"], keepAsLocationToken: true },
  { phrase: "rajabasa", primary: ["bandar-lampung"], keepAsLocationToken: true },
  {
    phrase: "bandung",
    primary: ["bandung"],
    secondary: ["bandung-barat", "bandung-kab"],
  },
  {
    phrase: "bdg",
    primary: ["bandung"],
    secondary: ["bandung-barat", "bandung-kab"],
  },
  { phrase: "kbb", primary: ["bandung-barat"] },
  { phrase: "pangkalpinang", primary: ["bangka-belitung"] },
  { phrase: "babel", primary: ["bangka-belitung"] },
  { phrase: "pkp", primary: ["bangka-belitung"] },
  { phrase: "bangka", primary: ["bangka-belitung"] },
  { phrase: "rangkui", primary: ["bangka-belitung"], keepAsLocationToken: true },
  { phrase: "sungailiat", primary: ["bangka-belitung"], keepAsLocationToken: true },
  { phrase: "koba", primary: ["bangka-belitung"], keepAsLocationToken: true },
  { phrase: "toboali", primary: ["bangka-belitung"], keepAsLocationToken: true },
  { phrase: "mentok", primary: ["bangka-belitung"], keepAsLocationToken: true },
  { phrase: "muntok", primary: ["bangka-belitung"], keepAsLocationToken: true },
  { phrase: "namang", primary: ["bangka-belitung"], keepAsLocationToken: true },
  { phrase: "perlang", primary: ["bangka-belitung"], keepAsLocationToken: true },
  { phrase: "mapur", primary: ["bangka-belitung"], keepAsLocationToken: true },
  { phrase: "kace", primary: ["bangka-belitung"], keepAsLocationToken: true },
  { phrase: "bangkalan", primary: ["bangkalan"] },
  { phrase: "bkl", primary: ["bangkalan"] },
  { phrase: "suramadu", primary: ["bangkalan"], keepAsLocationToken: true },
  { phrase: "kamal", primary: ["bangkalan"], keepAsLocationToken: true },
  { phrase: "banten", primary: ["banten"] },
  { phrase: "serang", primary: ["banten"], keepAsLocationToken: true },
  { phrase: "lebak", primary: ["banten"], keepAsLocationToken: true },
  { phrase: "rangkasbitung", primary: ["banten"], keepAsLocationToken: true },
  { phrase: "kp3b", primary: ["banten"], keepAsLocationToken: true },
  { phrase: "bantul", primary: ["bantul"] },
  { phrase: "btl", primary: ["bantul"] },
  { phrase: "parangtritis", primary: ["bantul"], keepAsLocationToken: true },
  { phrase: "sewon", primary: ["bantul"], keepAsLocationToken: true },
  { phrase: "banguntapan", primary: ["bantul"], keepAsLocationToken: true },
  { phrase: "imogiri", primary: ["bantul"], keepAsLocationToken: true },
  { phrase: "banyumas", primary: ["banyumas"] },
  { phrase: "bms", primary: ["banyumas"] },
  { phrase: "purwokerto", primary: ["banyumas"], keepAsLocationToken: true },
  { phrase: "sokaraja", primary: ["banyumas"], keepAsLocationToken: true },
  { phrase: "ajibarang", primary: ["banyumas"], keepAsLocationToken: true },
  { phrase: "banyuwangi", primary: ["banyuwangi"] },
  { phrase: "bwi", primary: ["banyuwangi"] },
  { phrase: "ketapang", primary: ["banyuwangi"], keepAsLocationToken: true },
  { phrase: "genteng", primary: ["banyuwangi"], keepAsLocationToken: true },
  { phrase: "rogojampi", primary: ["banyuwangi"], keepAsLocationToken: true },
  { phrase: "muncar", primary: ["banyuwangi"], keepAsLocationToken: true },
  { phrase: "kalibaru", primary: ["banyuwangi"], keepAsLocationToken: true },
  { phrase: "batam", primary: ["batam"] },
  { phrase: "bth", primary: ["batam"] },
  { phrase: "nagoya", primary: ["batam"], keepAsLocationToken: true },
  { phrase: "sekupang", primary: ["batam"], keepAsLocationToken: true },
  { phrase: "ciujung", primary: ["bbws-c3"] },
  { phrase: "cidanau", primary: ["bbws-c3"] },
  { phrase: "cidurian", primary: ["bbws-c3"] },
  { phrase: "pandeglang", primary: ["bbws-c3"] },
  { phrase: "pamarayan", primary: ["bbws-c3"], keepAsLocationToken: true },
  { phrase: "cisimeut", primary: ["bbws-c3"], keepAsLocationToken: true },
  { phrase: "peusar", primary: ["bbws-c3"], keepAsLocationToken: true },
  { phrase: "citarum", primary: ["bbws-citarum"] },
  { phrase: "cipunagara", primary: ["bbws-citarum"], keepAsLocationToken: true },
  { phrase: "subang", primary: ["bbws-citarum"] },
  { phrase: "sapan", primary: ["bbws-citarum"], keepAsLocationToken: true },
  { phrase: "kamasan", primary: ["bbws-citarum"], keepAsLocationToken: true },
  { phrase: "kepahiang", primary: ["bbws-sumatera-8"], keepAsLocationToken: true },
  { phrase: "damarpura", primary: ["bbws-sumatera-8"], keepAsLocationToken: true },
  { phrase: "bekasi", primary: ["bekasi"] },
  { phrase: "bks", primary: ["bekasi"] },
  { phrase: "bengkulu", primary: ["bengkulu"] },
  { phrase: "bgl", primary: ["bengkulu"] },
  { phrase: "bku", primary: ["bengkulu"] },
  { phrase: "anggut", primary: ["bengkulu"], keepAsLocationToken: true },
  { phrase: "binamarga", primary: ["binamarga-nontol"] },
  { phrase: "mitradarat", primary: ["binamarga-nontol"] },
  { phrase: "gilimanuk", primary: ["binamarga-nontol"], keepAsLocationToken: true },
  { phrase: "jembrana", primary: ["binamarga-nontol"], keepAsLocationToken: true },
  { phrase: "bogor", primary: ["bogor"] },
  { phrase: "bgr", primary: ["bogor"] },
  { phrase: "bondowoso", primary: ["bondowoso"] },
  { phrase: "bws", primary: ["bondowoso"] },
  { phrase: "boyolali", primary: ["boyolali"] },
  { phrase: "byl", primary: ["boyolali"] },
  { phrase: "ampel", primary: ["boyolali"], keepAsLocationToken: true },
  { phrase: "cepogo", primary: ["boyolali"], keepAsLocationToken: true },
  { phrase: "bpjt", primary: ["bpjt-tol"] },
  { phrase: "palindra", primary: ["bpjt-tol"], keepAsLocationToken: true },
  { phrase: "bakauheni", primary: ["bpjt-tol"], keepAsLocationToken: true },
  { phrase: "bocimi", primary: ["bpjt-tol"], keepAsLocationToken: true },
  { phrase: "bukittinggi", primary: ["bukittinggi"] },
  { phrase: "bkt", primary: ["bukittinggi"] },
  { phrase: "mandiangin", primary: ["bukittinggi"], keepAsLocationToken: true },
  { phrase: "ciamis", primary: ["ciamis"] },
  { phrase: "cms", primary: ["ciamis"] },
  { phrase: "cianjur", primary: ["cianjur"] },
  { phrase: "cjr", primary: ["cianjur"] },
  {
    phrase: "cipanas",
    primary: ["cianjur"],
    secondary: ["garut"],
    keepAsLocationToken: true,
  },
  { phrase: "cimahi", primary: ["cimahi"] },
  { phrase: "cmh", primary: ["cimahi"] },
  { phrase: "cirebon", primary: ["cirebon"] },
  { phrase: "crb", primary: ["cirebon"] },
  { phrase: "demak", primary: ["demak"] },
  { phrase: "dmk", primary: ["demak"] },
  { phrase: "mranggen", primary: ["demak"], keepAsLocationToken: true },
  { phrase: "sayung", primary: ["demak"], keepAsLocationToken: true },
  { phrase: "denpasar", primary: ["denpasar"] },
  { phrase: "dps", primary: ["denpasar"] },
  { phrase: "bali", primary: ["denpasar"] },
  { phrase: "sanur", primary: ["denpasar"], keepAsLocationToken: true },
  { phrase: "renon", primary: ["denpasar"], keepAsLocationToken: true },
  { phrase: "sesetan", primary: ["denpasar"], keepAsLocationToken: true },
  { phrase: "garut", primary: ["garut"] },
  { phrase: "grt", primary: ["garut"] },
  { phrase: "tarogong", primary: ["garut"], keepAsLocationToken: true },
  { phrase: "limbangan", primary: ["garut"], keepAsLocationToken: true },
  { phrase: "malangbong", primary: ["garut"], keepAsLocationToken: true },
  { phrase: "kadungora", primary: ["garut"], keepAsLocationToken: true },
  { phrase: "gresik", primary: ["gresik"] },
  { phrase: "gsk", primary: ["gresik"] },
  { phrase: "menganti", primary: ["gresik"], keepAsLocationToken: true },
  { phrase: "manyar", primary: ["gresik"], keepAsLocationToken: true },
  { phrase: "kebomas", primary: ["gresik"], keepAsLocationToken: true },
  { phrase: "driyorejo", primary: ["gresik"], keepAsLocationToken: true },
  { phrase: "grobogan", primary: ["grobogan"] },
  { phrase: "grb", primary: ["grobogan"] },
  { phrase: "purwodadi", primary: ["grobogan"], keepAsLocationToken: true },
  { phrase: "indramayu", primary: ["indramayu"] },
  { phrase: "imy", primary: ["indramayu"] },
  { phrase: "jatibarang", primary: ["indramayu"], keepAsLocationToken: true },
  { phrase: "karangampel", primary: ["indramayu"], keepAsLocationToken: true },
  { phrase: "jakarta", primary: ["jakarta"] },
  { phrase: "jkt", primary: ["jakarta"] },
  { phrase: "jakpus", primary: ["jakarta"] },
  { phrase: "jakbar", primary: ["jakarta"] },
  { phrase: "jaksel", primary: ["jakarta"] },
  { phrase: "jaktim", primary: ["jakarta"] },
  { phrase: "jakut", primary: ["jakarta"] },
  { phrase: "jambi", primary: ["jambi"] },
  { phrase: "jmb", primary: ["jambi"] },
  { phrase: "djb", primary: ["jambi"] },
  { phrase: "siginjai", primary: ["jambi"], keepAsLocationToken: true },
  { phrase: "telanaipura", primary: ["jambi"], keepAsLocationToken: true },
  { phrase: "jepara", primary: ["jepara"] },
  { phrase: "jpr", primary: ["jepara"] },
  { phrase: "jombang", primary: ["jombang"] },
  { phrase: "jbg", primary: ["jombang"] },
  { phrase: "mojoagung", primary: ["jombang"], keepAsLocationToken: true },
  { phrase: "peterongan", primary: ["jombang"], keepAsLocationToken: true },
  { phrase: "karanganyar", primary: ["karanganyar"] },
  { phrase: "kra", primary: ["karanganyar"] },
  { phrase: "colomadu", primary: ["karanganyar"], keepAsLocationToken: true },
  { phrase: "tawangmangu", primary: ["karanganyar"], keepAsLocationToken: true },
  { phrase: "palur", primary: ["karanganyar"], keepAsLocationToken: true },
  { phrase: "kebumen", primary: ["kebumen"] },
  { phrase: "kbm", primary: ["kebumen"] },
  { phrase: "gombong", primary: ["kebumen"], keepAsLocationToken: true },
  { phrase: "kediri", primary: ["kediri"] },
  { phrase: "kdr", primary: ["kediri"] },
  { phrase: "kendal", primary: ["kendal"] },
  { phrase: "kdl", primary: ["kendal"] },
  { phrase: "kaliwungu", primary: ["kendal"], keepAsLocationToken: true },
  { phrase: "weleri", primary: ["kendal"], keepAsLocationToken: true },
  { phrase: "klaten", primary: ["klaten"] },
  { phrase: "klt", primary: ["klaten"] },
  { phrase: "delanggu", primary: ["klaten"], keepAsLocationToken: true },
  { phrase: "kuningan", primary: ["kuningan"] },
  { phrase: "madiun", primary: ["madiun"] },
  { phrase: "magelang", primary: ["magelang"] },
  { phrase: "mgl", primary: ["magelang"] },
  { phrase: "tidar", primary: ["magelang"], keepAsLocationToken: true },
  { phrase: "magetan", primary: ["magetan"] },
  { phrase: "mgt", primary: ["magetan"] },
  { phrase: "sarangan", primary: ["magetan"], keepAsLocationToken: true },
  { phrase: "panekan", primary: ["magetan"], keepAsLocationToken: true },
  { phrase: "malang", primary: ["malang"] },
  { phrase: "mlg", primary: ["malang"] },
  { phrase: "blimbing", primary: ["malang"], keepAsLocationToken: true },
  { phrase: "klojen", primary: ["malang"], keepAsLocationToken: true },
  { phrase: "lowokwaru", primary: ["malang"], keepAsLocationToken: true },
  { phrase: "sukun", primary: ["malang"], keepAsLocationToken: true },
  { phrase: "kedungkandang", primary: ["malang"], keepAsLocationToken: true },
  { phrase: "metro", primary: ["metro"] },
  { phrase: "dam raman", primary: ["metro"], keepAsLocationToken: true },
  { phrase: "tejo agung", primary: ["metro"], keepAsLocationToken: true },
  { phrase: "mojokerto", primary: ["mojokerto-kab"] },
  { phrase: "mjk", primary: ["mojokerto-kab"] },
  { phrase: "pacet", primary: ["mojokerto-kab"], keepAsLocationToken: true },
  { phrase: "trawas", primary: ["mojokerto-kab"], keepAsLocationToken: true },
  { phrase: "mojosari", primary: ["mojokerto-kab"], keepAsLocationToken: true },
  { phrase: "sooko", primary: ["mojokerto-kab"], keepAsLocationToken: true },
  { phrase: "trowulan", primary: ["mojokerto-kab"], keepAsLocationToken: true },
  { phrase: "nganjuk", primary: ["nganjuk"] },
  { phrase: "ngk", primary: ["nganjuk"] },
  { phrase: "kertosono", primary: ["nganjuk"], keepAsLocationToken: true },
  { phrase: "warujayeng", primary: ["nganjuk"], keepAsLocationToken: true },
  { phrase: "padang", primary: ["padang"] },
  { phrase: "pdg", primary: ["padang"] },
  { phrase: "nanggalo", primary: ["padang"], keepAsLocationToken: true },
  { phrase: "ulak karang", primary: ["padang"], keepAsLocationToken: true },
  { phrase: "padangpanjang", primary: ["padang-panjang"] },
  { phrase: "ppj", primary: ["padang-panjang"] },
  { phrase: "palembang", primary: ["palembang"] },
  { phrase: "plg", primary: ["palembang"] },
  { phrase: "ampera", primary: ["palembang"], keepAsLocationToken: true },
  { phrase: "kambang iwak", primary: ["palembang"], keepAsLocationToken: true },
  { phrase: "punti kayu", primary: ["palembang"], keepAsLocationToken: true },
  {
    phrase: "pekalongan",
    primary: ["pekalongan"],
    secondary: ["pekalongan-kab"],
  },
  { phrase: "pkl", primary: ["pekalongan"], secondary: ["pekalongan-kab"] },
  { phrase: "kajen", primary: ["pekalongan-kab"], keepAsLocationToken: true },
  { phrase: "wiradesa", primary: ["pekalongan-kab"], keepAsLocationToken: true },
  { phrase: "kedungwuni", primary: ["pekalongan-kab"], keepAsLocationToken: true },
  { phrase: "pekanbaru", primary: ["pekanbaru"] },
  { phrase: "pku", primary: ["pekanbaru"] },
  { phrase: "marpoyan", primary: ["pekanbaru"], keepAsLocationToken: true },
  { phrase: "rumbai", primary: ["pekanbaru"], keepAsLocationToken: true },
  { phrase: "pemalang", primary: ["pemalang"] },
  { phrase: "pml", primary: ["pemalang"] },
  { phrase: "randudongkal", primary: ["pemalang"], keepAsLocationToken: true },
  { phrase: "pematangsiantar", primary: ["pematangsiantar"] },
  { phrase: "siantar", primary: ["pematangsiantar"] },
  { phrase: "pms", primary: ["pematangsiantar"] },
  { phrase: "pessel", primary: ["pesisir-selatan"] },
  { phrase: "painan", primary: ["pesisir-selatan"], keepAsLocationToken: true },
  { phrase: "carocok", primary: ["pesisir-selatan"], keepAsLocationToken: true },
  { phrase: "ponorogo", primary: ["ponorogo"] },
  { phrase: "prg", primary: ["ponorogo"] },
  { phrase: "pringsewu", primary: ["pringsewu"] },
  { phrase: "psw", primary: ["pringsewu"] },
  { phrase: "gadingrejo", primary: ["pringsewu"], keepAsLocationToken: true },
  { phrase: "purworejo", primary: ["purworejo"] },
  { phrase: "pwr", primary: ["purworejo"] },
  { phrase: "kutoarjo", primary: ["purworejo"], keepAsLocationToken: true },
  { phrase: "rembang", primary: ["rembang"] },
  { phrase: "rbg", primary: ["rembang"] },
  { phrase: "lasem", primary: ["rembang"], keepAsLocationToken: true },
  { phrase: "sarang", primary: ["rembang"], keepAsLocationToken: true },
  { phrase: "pentungan", primary: ["rembang"], keepAsLocationToken: true },
  { phrase: "celangapan", primary: ["rembang"], keepAsLocationToken: true },
  { phrase: "salatiga", primary: ["salatiga"] },
  { phrase: "slg", primary: ["salatiga"] },
  { phrase: "tingkir", primary: ["salatiga"], keepAsLocationToken: true },
  { phrase: "sampang", primary: ["sampang"] },
  { phrase: "spg", primary: ["sampang"] },
  { phrase: "semarang", primary: ["semarang"] },
  { phrase: "smg", primary: ["semarang"] },
  { phrase: "tembalang", primary: ["semarang"], keepAsLocationToken: true },
  { phrase: "banyumanik", primary: ["semarang"], keepAsLocationToken: true },
  { phrase: "ngaliyan", primary: ["semarang"], keepAsLocationToken: true },
  { phrase: "pedurungan", primary: ["semarang"], keepAsLocationToken: true },
  { phrase: "pandanaran", primary: ["semarang"], keepAsLocationToken: true },
  { phrase: "situbondo", primary: ["situbondo"] },
  { phrase: "stb", primary: ["situbondo"] },
  { phrase: "besuki", primary: ["situbondo"], keepAsLocationToken: true },
  { phrase: "panarukan", primary: ["situbondo"], keepAsLocationToken: true },
  { phrase: "asembagus", primary: ["situbondo"], keepAsLocationToken: true },
  { phrase: "solok", primary: ["solok"] },
  { phrase: "slk", primary: ["solok"] },
  { phrase: "selayo", primary: ["solok"], keepAsLocationToken: true },
  { phrase: "sumedang", primary: ["sumedang"] },
  { phrase: "smd", primary: ["sumedang"] },
  { phrase: "surakarta", primary: ["surakarta"] },
  { phrase: "solo", primary: ["surakarta"] },
  { phrase: "ska", primary: ["surakarta"] },
  { phrase: "manahan", primary: ["surakarta"], keepAsLocationToken: true },
  { phrase: "jebres", primary: ["surakarta"], keepAsLocationToken: true },
  { phrase: "laweyan", primary: ["surakarta"], keepAsLocationToken: true },
  { phrase: "banjarsari", primary: ["surakarta"], keepAsLocationToken: true },
  { phrase: "sukabumi", primary: ["sukabumi-kab"] },
  { phrase: "cibadak", primary: ["sukabumi-kab"], keepAsLocationToken: true },
  { phrase: "cisaat", primary: ["sukabumi-kab"], keepAsLocationToken: true },
  { phrase: "sukoharjo", primary: ["sukoharjo"] },
  { phrase: "skh", primary: ["sukoharjo"] },
  { phrase: "kartasura", primary: ["sukoharjo"], keepAsLocationToken: true },
  { phrase: "solobaru", primary: ["sukoharjo"], keepAsLocationToken: true },
  {
    phrase: "tangerang",
    primary: ["tangerang"],
    secondary: ["tangerang-kab"],
  },
  {
    phrase: "tng",
    primary: ["tangerang"],
    secondary: ["tangerang-kab"],
  },
  {
    phrase: "tasikmalaya",
    primary: ["tasikmalaya"],
    secondary: ["tasikmalaya-kab"],
  },
  {
    phrase: "tasik",
    primary: ["tasikmalaya"],
    secondary: ["tasikmalaya-kab"],
  },
  // District/sub-area hints (kept in locationTokens so camera name matching still filters by them)
  { phrase: "lembang", primary: ["bandung-barat"], keepAsLocationToken: true },
  {
    phrase: "padalarang",
    primary: ["bandung-barat"],
    keepAsLocationToken: true,
  },
  { phrase: "cimareme", primary: ["bandung-barat"], keepAsLocationToken: true },
  { phrase: "soreang", primary: ["bandung-kab"], keepAsLocationToken: true },
  { phrase: "soroja", primary: ["bandung-kab"], keepAsLocationToken: true },
  { phrase: "jatinangor", primary: ["sumedang"], keepAsLocationToken: true },
  {
    phrase: "singaparna",
    primary: ["tasikmalaya-kab"],
    keepAsLocationToken: true,
  },
  {
    phrase: "tigaraksa",
    primary: ["tangerang-kab"],
    keepAsLocationToken: true,
  },
  { phrase: "cikupa", primary: ["tangerang-kab"], keepAsLocationToken: true },
  { phrase: "balaraja", primary: ["tangerang-kab"], keepAsLocationToken: true },
  { phrase: "temanggung", primary: ["temanggung"] },
  { phrase: "tmg", primary: ["temanggung"] },
  { phrase: "parakan", primary: ["temanggung"], keepAsLocationToken: true },
  { phrase: "ngadirejo", primary: ["temanggung"], keepAsLocationToken: true },
  { phrase: "kranggan", primary: ["temanggung"], keepAsLocationToken: true },
  { phrase: "pringsurat", primary: ["temanggung"], keepAsLocationToken: true },
  { phrase: "trenggalek", primary: ["trenggalek"] },
  { phrase: "tgx", primary: ["trenggalek"] },
  { phrase: "panggul", primary: ["trenggalek"], keepAsLocationToken: true },
  { phrase: "munjungan", primary: ["trenggalek"], keepAsLocationToken: true },
  { phrase: "tuban", primary: ["tuban"] },
  { phrase: "tbn", primary: ["tuban"] },
  { phrase: "jenu", primary: ["tuban"], keepAsLocationToken: true },
  { phrase: "semanding", primary: ["tuban"], keepAsLocationToken: true },
  { phrase: "tulungagung", primary: ["tulungagung"] },
  { phrase: "tlg", primary: ["tulungagung"] },
  { phrase: "ngunut", primary: ["tulungagung"], keepAsLocationToken: true },
  { phrase: "wonogiri", primary: ["wonogiri"] },
  { phrase: "wng", primary: ["wonogiri"] },
  { phrase: "selogiri", primary: ["wonogiri"], keepAsLocationToken: true },
  { phrase: "wonosobo", primary: ["wonosobo"] },
  { phrase: "wsb", primary: ["wonosobo"] },
  { phrase: "dieng", primary: ["wonosobo"], keepAsLocationToken: true },
  { phrase: "kertek", primary: ["wonosobo"], keepAsLocationToken: true },
  { phrase: "yogyakarta", primary: ["yogyakarta"] },
  { phrase: "jogja", primary: ["yogyakarta"] },
  { phrase: "yogya", primary: ["yogyakarta"] },
  { phrase: "jogjakota", primary: ["yogyakarta"] },
  { phrase: "malioboro", primary: ["yogyakarta"], keepAsLocationToken: true },
  { phrase: "kotabaru", primary: ["yogyakarta"], keepAsLocationToken: true },
];

const QUERY_STOPWORDS = new Set([
  "daerah",
  "area",
  "wilayah",
  "sekitar",
  "dekat",
  "deket",
  "situ",
  "sana",
  "sini",
  "disitu",
  "disana",
  "disini",
  "di",
  "ke",
  "dari",
  "yang",
  "dan",
  "atau",
  "apa",
  "apakah",
  "lagi",
  "sedang",
  "sekarang",
  "saat",
  "ini",
  "hujan",
  "gerimis",
  "cerah",
  "mendung",
  "cuaca",
  "macet",
  "lancar",
  "ramai",
  "sepi",
  "kondisi",
  "situasi",
  "keadaan",
  "tidak",
  "gak",
  "ga",
  "nggak",
  "enggak",
  "kah",
  "dong",
  "tolong",
  "cek",
  "liat",
  "lihat",
  "mau",
  "ingin",
  "pengen",
  "pengin",
  "tunjukin",
  "tunjukkan",
  "tampilkan",
  "perlihatkan",
  "intip",
  "kirim",
  "kirimkan",
  "foto",
  "video",
  "klip",
  "live",
  "pantau",
  "cctv",
  "kamera",
  "camera",
  "clear",
  "bagaimana",
  "gimana",
  "sekitaran",
  "seputaran",
  "ya",
  "nih",
  "sih",
  "gitu",
  "jalan",
  "jl",
]);

const normalizeText = (input: string): string => {
  return String(input || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const escapeRegex = (value: string): string => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

interface ParsedUnifiedQuery {
  normalized: string;
  primaryRegions: string[];
  secondaryRegions: string[];
  locationTokens: string[];
  geocodeQuery: string;
}

const parseUnifiedQuery = (rawQuery: string): ParsedUnifiedQuery => {
  const normalized = normalizeText(rawQuery);
  const primarySet = new Set<string>();
  const secondarySet = new Set<string>();
  let remaining = normalized;

  for (const rule of REGION_HINT_RULES) {
    // Do not strip city names when preceded by "jalan" / "jl" (e.g. "jalan jakarta bandung")
    const streetPrefixRegex = new RegExp(
      `\\b(?:jalan|jl)\\s+${escapeRegex(rule.phrase)}\\b`,
      "i"
    );
    const phraseRegex = new RegExp(`\\b${escapeRegex(rule.phrase)}\\b`, "i");
    if (!phraseRegex.test(remaining)) continue;

    if (!rule.keepAsLocationToken && streetPrefixRegex.test(remaining)) {
      // Used as street name (e.g., "jalan jakarta") — keep as location token!
      continue;
    }

    for (const r of rule.primary) primarySet.add(r);
    for (const r of rule.secondary || []) {
      if (!primarySet.has(r)) secondarySet.add(r);
    }

    if (!rule.keepAsLocationToken) {
      remaining = remaining.replace(
        new RegExp(`\\b${escapeRegex(rule.phrase)}\\b`, "gi"),
        " "
      );
    }
  }

  const locationTokens = Array.from(
    new Set(
      remaining
        .split(/\s+/)
        .map((t) => t.trim())
        .filter((t) => t.length >= 2 && !QUERY_STOPWORDS.has(t))
    )
  );

  // Build clean query for Nominatim fallback (preserve meaningful non-stopword terms)
  const geocodeTokens = normalized
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !QUERY_STOPWORDS.has(t));
  const geocodeQuery = geocodeTokens.join(" ") || rawQuery.trim();

  return {
    normalized,
    primaryRegions: Array.from(primarySet),
    secondaryRegions: Array.from(secondarySet),
    locationTokens,
    geocodeQuery,
  };
};

interface LoadedCameraEntry {
  camera: CctvCamera;
  regionName: string;
  coordinatesSource: "upstream" | "enriched" | "none";
}

const stripRaw = (
  match: UnifiedCameraMatch
): Omit<UnifiedCameraMatch, "raw"> => {
  const { raw: _raw, ...rest } = match;
  return rest;
};

export class CctvService {
  listRegions(): RegionInfo[] {
    return listRegionProviders();
  }

  private enrichCameras(
    cameras: CctvCamera[],
    overrides?: CoordinateOverrideMap
  ): Array<{
    camera: CctvCamera;
    coordinatesSource: "upstream" | "enriched" | "none";
  }> {
    const map = overrides ?? geocodingService.loadCoordOverrides();
    return cameras.map((cam) => {
      const applied = geocodingService.applyCoordOverride(cam, map);
      return { camera: applied.camera, coordinatesSource: applied.source };
    });
  }

  private async loadCamerasAcrossRegions(
    regionFilters?: string[],
    refresh = false
  ): Promise<{
    entries: LoadedCameraEntry[];
    providersUsed: IRegionProvider[];
    failedRegions: Array<{ region: string; error: string }>;
  }> {
    const providersToLoad =
      regionFilters && regionFilters.length > 0
        ? resolveRegionProviders(regionFilters)
        : listAllRegionProviders();

    const overrides = geocodingService.loadCoordOverrides();
    const settled = await Promise.allSettled(
      providersToLoad.map(async (provider) => {
        const cameras = await provider.listCameras(refresh);
        return {
          provider,
          cameras: this.enrichCameras(cameras, overrides),
        };
      })
    );

    const entries: LoadedCameraEntry[] = [];
    const failedRegions: Array<{ region: string; error: string }> = [];

    for (let i = 0; i < settled.length; i++) {
      const result = settled[i];
      const provider = providersToLoad[i];
      if (result.status === "fulfilled") {
        for (const item of result.value.cameras) {
          entries.push({
            camera: item.camera,
            regionName: provider.regionName,
            coordinatesSource: item.coordinatesSource,
          });
        }
      } else {
        const message =
          result.reason instanceof Error
            ? result.reason.message
            : String(result.reason);
        console.warn(
          `[CCTV] Failed loading region '${provider.regionCode}':`,
          message
        );
        failedRegions.push({ region: provider.regionCode, error: message });
      }
    }

    return { entries, providersUsed: providersToLoad, failedRegions };
  }

  async findAllCameras({
    region,
    page,
    limit,
    search,
    agency,
    refresh = false,
  }: FindCamerasOptions): Promise<PaginatedCamerasResult> {
    const provider = getRegionProvider(region);
    const rawCameras = await provider.listCameras(refresh);
    let cameras = this.enrichCameras(rawCameras).map((c) => c.camera);

    if (search) {
      const q = search.toLowerCase();
      cameras = cameras.filter(
        (cam) =>
          cam.name.toLowerCase().includes(q) ||
          cam.id.toLowerCase().includes(q) ||
          (cam.agency && cam.agency.toLowerCase().includes(q))
      );
    }

    if (agency) {
      const targetAgency = agency.toLowerCase();
      cameras = cameras.filter(
        (cam) => cam.agency && cam.agency.toLowerCase() === targetAgency
      );
    }

    const total = cameras.length;
    const offset = (page - 1) * limit;
    const results = cameras.slice(offset, offset + limit);

    return { results, total };
  }

  async findNearestCameras({
    region,
    lat,
    lng,
    limit,
    search,
    refresh = false,
  }: FindNearestCamerasOptions): Promise<CctvCameraWithDistance[]> {
    const provider = getRegionProvider(region);
    const rawCameras = await provider.listCameras(refresh);
    let cameras = this.enrichCameras(rawCameras).map((c) => c.camera);

    if (search) {
      const q = search.toLowerCase();
      cameras = cameras.filter((cam) => cam.name.toLowerCase().includes(q));
    }

    const withDistance: CctvCameraWithDistance[] = cameras
      .filter((cam) => cam.lat !== null && cam.lng !== null)
      .map((cam) => ({
        ...cam,
        distanceKm: haversineDistanceKm(
          lat,
          lng,
          cam.lat as number,
          cam.lng as number
        ),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm);

    return withDistance.slice(0, limit);
  }

  async findOneCamera(region: string, cameraId: string): Promise<CctvCamera> {
    const provider = getRegionProvider(region);
    const camera = await provider.getCameraById(cameraId);

    if (!camera) {
      throw new NotFoundError(
        `CCTV camera '${cameraId}' not found in region '${provider.regionCode}'`
      );
    }

    return geocodingService.applyCoordOverride(camera).camera;
  }

  async captureScreenshot(
    region: string,
    cameraId: string,
    options: ScreenshotOptions = {}
  ): Promise<CameraCaptureResult> {
    const provider = getRegionProvider(region);
    const camera = await this.findOneCamera(region, cameraId);
    const capture = await provider.captureScreenshot(camera, options);

    return { camera, capture };
  }

  async captureClip(
    region: string,
    cameraId: string,
    options: ClipOptions = {}
  ): Promise<CameraCaptureResult> {
    const provider = getRegionProvider(region);
    const camera = await this.findOneCamera(region, cameraId);
    const capture = await provider.captureClip(camera, options);

    return { camera, capture };
  }

  /**
   * Unified cross-region camera search supporting text queries, optional region filters,
   * optional coordinates, and automatic forward-geocoding fallback when a landmark/street
   * doesn't appear verbatim in CCTV camera names.
   */
  async searchAllCameras(
    options: UnifiedSearchOptions
  ): Promise<UnifiedSearchResult> {
    const {
      query,
      regions,
      lat,
      lng,
      maxDistanceKm,
      page,
      limit,
      geocodeFallback = true,
      refresh = false,
    } = options;

    const hasCoords =
      typeof lat === "number" &&
      Number.isFinite(lat) &&
      typeof lng === "number" &&
      Number.isFinite(lng);
    const trimmedQuery = String(query || "").trim();

    // Pure coordinate lookup when no text query is provided
    if (!trimmedQuery && hasCoords) {
      const nearest = await this.findAllNearestCameras({
        lat: lat as number,
        lng: lng as number,
        limit: page * limit,
        maxDistanceKm,
        regions,
        refresh,
      });
      const offset = (page - 1) * limit;
      return {
        results: nearest.results.slice(offset, offset + limit),
        total: nearest.results.length,
        matchStrategy: nearest.matchStrategy,
        detectedRegions: nearest.detectedRegions,
        resolvedAddress: nearest.resolvedAddress,
        failedRegions: nearest.failedRegions,
      };
    }

    const { entries, failedRegions } = await this.loadCamerasAcrossRegions(
      regions,
      refresh
    );

    // No query and no coords: return paginated list across requested/all regions
    if (!trimmedQuery) {
      const allMatches: UnifiedCameraMatch[] = entries.map((e) => ({
        ...e.camera,
        regionName: e.regionName,
        distanceKm: null,
        coordinatesSource: e.coordinatesSource,
      }));
      const offset = (page - 1) * limit;
      return {
        results: allMatches.slice(offset, offset + limit),
        total: allMatches.length,
        matchStrategy: "text_search",
        detectedRegions: regions ?? [],
        ...(failedRegions.length > 0 ? { failedRegions } : {}),
      };
    }

    const parsed = parseUnifiedQuery(trimmedQuery);
    const detectedRegions = [
      ...parsed.primaryRegions,
      ...parsed.secondaryRegions,
    ];
    const hasRegionHint = detectedRegions.length > 0;
    const phraseTarget = parsed.locationTokens.join(" ");

    const scored: UnifiedCameraMatch[] = [];

    for (const entry of entries) {
      const cam = entry.camera;
      const normName = normalizeText(cam.name);
      const normId = normalizeText(cam.id);
      const normAgency = normalizeText(cam.agency || "");
      const normRegion = normalizeText(`${cam.region} ${entry.regionName}`);

      let distanceKm: number | null = null;
      if (hasCoords && cam.lat !== null && cam.lng !== null) {
        distanceKm = haversineDistanceKm(
          lat as number,
          lng as number,
          cam.lat,
          cam.lng
        );
        if (maxDistanceKm !== undefined && distanceKm > maxDistanceKm) {
          continue;
        }
      }

      let score = 0;
      let matchedTokens = 0;

      if (parsed.locationTokens.length > 0) {
        for (const token of parsed.locationTokens) {
          const wordRegex = new RegExp(`\\b${escapeRegex(token)}\\b`, "i");
          if (wordRegex.test(normName)) {
            score += 45;
            matchedTokens++;
          } else if (normName.includes(token)) {
            score += 28;
            matchedTokens++;
          } else if (
            normId.includes(token) ||
            normAgency.includes(token) ||
            normRegion.includes(token)
          ) {
            score += 12;
            matchedTokens++;
          }
        }

        if (matchedTokens === 0) {
          continue;
        }

        if (
          parsed.locationTokens.length >= 2 &&
          matchedTokens === parsed.locationTokens.length
        ) {
          score += 40;
        }

        if (phraseTarget.length >= 4 && normName.includes(phraseTarget)) {
          score += 35;
        }

        if (hasRegionHint) {
          if (parsed.primaryRegions.includes(cam.region)) {
            score += 50;
          } else if (parsed.secondaryRegions.includes(cam.region)) {
            score += 20;
          } else {
            score -= 35;
          }
        }
      } else if (hasRegionHint) {
        // User queried only a region name (e.g. "jakarta" or "bandung")
        if (parsed.primaryRegions.includes(cam.region)) {
          score = 60;
        } else if (parsed.secondaryRegions.includes(cam.region)) {
          score = 30;
        } else {
          continue;
        }
      } else {
        // Fallback substring match on raw normalized query
        if (!normName.includes(parsed.normalized)) {
          continue;
        }
        score = 40;
      }

      if (score <= 0) continue;

      if (distanceKm !== null) {
        score += Math.max(0, 25 - distanceKm * 1.5);
      }

      scored.push({
        ...cam,
        regionName: entry.regionName,
        distanceKm,
        score: Number(score.toFixed(2)),
        coordinatesSource: entry.coordinatesSource,
      });
    }

    scored.sort((a, b) => {
      const diff = (b.score ?? 0) - (a.score ?? 0);
      if (diff !== 0) return diff;
      if (a.distanceKm !== null && b.distanceKm !== null) {
        return a.distanceKm - b.distanceKm;
      }
      return a.name.localeCompare(b.name);
    });

    if (scored.length > 0) {
      const offset = (page - 1) * limit;
      return {
        results: scored.slice(offset, offset + limit),
        total: scored.length,
        matchStrategy: hasCoords ? "combined" : "text_search",
        detectedRegions,
        ...(failedRegions.length > 0 ? { failedRegions } : {}),
      };
    }

    // No direct text matches — attempt forward geocoding fallback (e.g., landmark/mall/street name)
    if (geocodeFallback) {
      const regionHint = parsed.primaryRegions[0] ?? regions?.[0];
      const geocoded = await geocodingService.geocodeText(
        parsed.geocodeQuery,
        regionHint
      );

      if (geocoded) {
        const nearest = await this.findAllNearestCameras({
          lat: geocoded.lat,
          lng: geocoded.lng,
          limit: Math.max(page * limit, 10),
          maxDistanceKm: maxDistanceKm ?? 25,
          regions:
            regions && regions.length > 0
              ? regions
              : detectedRegions.length > 0
                ? detectedRegions
                : undefined,
          refresh,
        });

        const offset = (page - 1) * limit;
        return {
          results: nearest.results.slice(offset, offset + limit),
          total: nearest.results.length,
          matchStrategy: "text_geocode_nearest",
          detectedRegions:
            detectedRegions.length > 0
              ? detectedRegions
              : nearest.detectedRegions,
          resolvedLocation: geocoded,
          resolvedAddress: nearest.resolvedAddress || geocoded.displayName,
          ...(failedRegions.length > 0 ? { failedRegions } : {}),
        };
      }
    }

    return {
      results: [],
      total: 0,
      matchStrategy: "text_search",
      detectedRegions,
      ...(failedRegions.length > 0 ? { failedRegions } : {}),
    };
  }

  /**
   * Unified cross-region nearest CCTV lookup.
   * Uses Haversine distance across all cameras with native or enriched coordinates,
   * and automatically falls back to reverse-geocoding street/suburb matching when
   * coordinates fall inside regions with coordinate-less cameras (such as Jakarta & Bogor).
   */
  async findAllNearestCameras(
    options: UnifiedNearestOptions
  ): Promise<UnifiedNearestResult> {
    const {
      lat,
      lng,
      limit,
      maxDistanceKm,
      regions,
      search,
      refresh = false,
    } = options;

    const { entries, failedRegions } = await this.loadCamerasAcrossRegions(
      regions,
      refresh
    );

    const detectedRegions = detectRegionsForCoordinate(lat, lng);
    const searchNorm = search ? normalizeText(search) : "";

    const filteredEntries = searchNorm
      ? entries.filter((e) => normalizeText(e.camera.name).includes(searchNorm))
      : entries;

    const withDistance: UnifiedCameraMatch[] = filteredEntries
      .filter((e) => e.camera.lat !== null && e.camera.lng !== null)
      .map((e) => ({
        ...e.camera,
        regionName: e.regionName,
        distanceKm: haversineDistanceKm(
          lat,
          lng,
          e.camera.lat as number,
          e.camera.lng as number
        ),
        coordinatesSource: e.coordinatesSource,
      }))
      .filter((cam) =>
        maxDistanceKm !== undefined
          ? (cam.distanceKm as number) <= maxDistanceKm
          : true
      )
      .sort((a, b) => (a.distanceKm as number) - (b.distanceKm as number));

    // Check whether the coordinate falls inside a region that still has coordinate-less cameras
    const targetFallbackRegions =
      regions && regions.length > 0
        ? detectedRegions.filter((r) =>
            regions.some(
              (f) => getRegionProvider(f).regionCode.toLowerCase() === r
            )
          )
        : detectedRegions;

    const unlocatedInDetectedRegion = filteredEntries.filter(
      (e) =>
        targetFallbackRegions.includes(e.camera.region) &&
        (e.camera.lat === null || e.camera.lng === null)
    );

    const closestKm = withDistance[0]?.distanceKm ?? Infinity;
    const goodMatchThresholdKm = Math.min(maxDistanceKm ?? 15, 6);
    const needsReverseFallback =
      unlocatedInDetectedRegion.length > 0 &&
      (withDistance.length === 0 || closestKm > goodMatchThresholdKm);

    if (!needsReverseFallback) {
      return {
        results: withDistance.slice(0, limit),
        matchStrategy: "coordinate_nearest",
        detectedRegions,
        ...(failedRegions.length > 0 ? { failedRegions } : {}),
      };
    }

    // Reverse-geocode fallback for Bogor / Jakarta (or any region with unlocated cameras)
    const reverseGeo = await geocodingService.reverseGeocode(lat, lng);
    const regionPool = filteredEntries.filter((e) =>
      targetFallbackRegions.includes(e.camera.region)
    );

    if (reverseGeo && reverseGeo.tokens.length > 0) {
      const roadTokens = new Set(
        normalizeText(reverseGeo.road || "")
          .split(/\s+/)
          .filter((t) => t.length >= 3)
      );

      const reverseScored: UnifiedCameraMatch[] = [];
      for (const entry of regionPool) {
        const normName = normalizeText(entry.camera.name);
        let score = 0;

        for (const token of reverseGeo.tokens) {
          const wordRegex = new RegExp(`\\b${escapeRegex(token)}\\b`, "i");
          if (wordRegex.test(normName)) {
            score += roadTokens.has(token) ? 60 : 35;
          } else if (normName.includes(token)) {
            score += roadTokens.has(token) ? 35 : 20;
          }
        }

        if (score > 0) {
          const dist =
            entry.camera.lat !== null && entry.camera.lng !== null
              ? haversineDistanceKm(
                  lat,
                  lng,
                  entry.camera.lat,
                  entry.camera.lng
                )
              : null;
          reverseScored.push({
            ...entry.camera,
            regionName: entry.regionName,
            distanceKm: dist,
            score,
            coordinatesSource: entry.coordinatesSource,
          });
        }
      }

      reverseScored.sort((a, b) => {
        const diff = (b.score ?? 0) - (a.score ?? 0);
        if (diff !== 0) return diff;
        if (a.distanceKm !== null && b.distanceKm !== null) {
          return a.distanceKm - b.distanceKm;
        }
        return a.name.localeCompare(b.name);
      });

      if (reverseScored.length > 0) {
        // Merge top reverse-geocoded matches with nearest known-coordinate cameras as backup candidates
        const seen = new Set(
          reverseScored.map((c) => `${c.region}:${c.id}`)
        );
        const merged = [...reverseScored];
        for (const near of withDistance) {
          const key = `${near.region}:${near.id}`;
          if (!seen.has(key)) {
            seen.add(key);
            merged.push(near);
          }
        }

        return {
          results: merged.slice(0, limit),
          matchStrategy: "reverse_geocode_fallback",
          detectedRegions,
          resolvedAddress: reverseGeo.displayName,
          ...(failedRegions.length > 0 ? { failedRegions } : {}),
        };
      }
    }

    // If reverse geocode had no direct name match, return closest enriched/coordinate cameras if available,
    // otherwise fall back to cameras in the detected region.
    if (withDistance.length > 0) {
      return {
        results: withDistance.slice(0, limit),
        matchStrategy: "coordinate_nearest",
        detectedRegions,
        ...(reverseGeo?.displayName
          ? { resolvedAddress: reverseGeo.displayName }
          : {}),
        ...(failedRegions.length > 0 ? { failedRegions } : {}),
      };
    }

    const fallbackResults: UnifiedCameraMatch[] = regionPool
      .slice(0, limit)
      .map((e) => ({
        ...e.camera,
        regionName: e.regionName,
        distanceKm: null,
        coordinatesSource: e.coordinatesSource,
      }));

    return {
      results: fallbackResults,
      matchStrategy: "reverse_geocode_fallback",
      detectedRegions,
      ...(reverseGeo?.displayName
        ? { resolvedAddress: reverseGeo.displayName }
        : {}),
      ...(failedRegions.length > 0 ? { failedRegions } : {}),
    };
  }

  private async resolveUnifiedCandidates(params: {
    query?: string;
    lat?: number;
    lng?: number;
    regions?: string[];
    maxCandidates: number;
    maxDistanceKm: number;
    refresh: boolean;
    actionLabel: string;
  }): Promise<{
    candidates: UnifiedCameraMatch[];
    matchStrategy: UnifiedMatchStrategy;
    resolvedLocation?: GeocodeResult;
    resolvedAddress?: string;
  }> {
    const trimmedQuery = String(params.query || "").trim();
    const hasCoords =
      typeof params.lat === "number" &&
      Number.isFinite(params.lat) &&
      typeof params.lng === "number" &&
      Number.isFinite(params.lng);

    if (!trimmedQuery && !hasCoords) {
      throw new BadRequestError(
        `Provide at least 'q' (query) or both 'lat' and 'lng' to ${params.actionLabel}`
      );
    }

    let candidates: UnifiedCameraMatch[] = [];
    let matchStrategy: UnifiedMatchStrategy = "text_search";
    let resolvedLocation: GeocodeResult | undefined;
    let resolvedAddress: string | undefined;

    const candidateFetchLimit = Math.max(params.maxCandidates, 6);

    if (trimmedQuery) {
      const searchRes = await this.searchAllCameras({
        query: trimmedQuery,
        regions: params.regions,
        lat: hasCoords ? params.lat : undefined,
        lng: hasCoords ? params.lng : undefined,
        maxDistanceKm: hasCoords ? params.maxDistanceKm : undefined,
        page: 1,
        limit: candidateFetchLimit,
        geocodeFallback: true,
        refresh: params.refresh,
      });
      candidates = searchRes.results;
      matchStrategy = searchRes.matchStrategy;
      resolvedLocation = searchRes.resolvedLocation;
      resolvedAddress = searchRes.resolvedAddress;
    } else if (hasCoords) {
      const nearestRes = await this.findAllNearestCameras({
        lat: params.lat as number,
        lng: params.lng as number,
        limit: candidateFetchLimit,
        maxDistanceKm: params.maxDistanceKm,
        regions: params.regions,
        refresh: params.refresh,
      });
      candidates = nearestRes.results;
      matchStrategy = nearestRes.matchStrategy;
      resolvedAddress = nearestRes.resolvedAddress;
    }

    if (candidates.length === 0) {
      const targetDesc = trimmedQuery
        ? `query '${trimmedQuery}'`
        : `coordinates (${params.lat}, ${params.lng})`;
      throw new NotFoundError(
        `No matching CCTV cameras found across supported regions for ${targetDesc}`
      );
    }

    return { candidates, matchStrategy, resolvedLocation, resolvedAddress };
  }

  /**
   * Single unified endpoint engine: resolves the best matching CCTV camera across ALL regions
   * by text query and/or coordinates, and automatically fails over across top candidates if
   * a municipal stream is offline or times out.
   */
  async captureUnifiedSnapshot(
    options: UnifiedSnapshotOptions
  ): Promise<UnifiedSnapshotResult> {
    const {
      query,
      lat,
      lng,
      regions,
      maxCandidates = 4,
      maxDistanceKm = 25,
      format,
      width,
      refresh = false,
    } = options;

    const { candidates, matchStrategy, resolvedLocation, resolvedAddress } =
      await this.resolveUnifiedCandidates({
        query,
        lat,
        lng,
        regions,
        maxCandidates,
        maxDistanceKm,
        refresh,
        actionLabel: "capture a unified CCTV snapshot",
      });

    const attempts = candidates.slice(0, maxCandidates);
    const failedAttempts: UnifiedSnapshotAttemptFailure[] = [];

    for (const candidate of attempts) {
      try {
        const provider = getRegionProvider(candidate.region);
        const capture = await provider.captureScreenshot(candidate, {
          format,
          width,
        });

        return {
          camera: candidate,
          capture,
          matchStrategy,
          resolvedLocation,
          resolvedAddress,
          candidates: candidates.slice(0, 5).map(stripRaw),
          failedAttempts,
        };
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        failedAttempts.push({
          region: candidate.region,
          cameraId: candidate.id,
          cameraName: candidate.name,
          error: message,
        });
      }
    }

    const summary = failedAttempts
      .map((a) => `${a.region}/${a.cameraId} (${a.cameraName}): ${a.error}`)
      .join("; ");
    throw new BadGatewayError(
      `Failed to capture CCTV snapshot after trying ${failedAttempts.length} candidate(s): ${summary}`
    );
  }

  /**
   * Unified cross-region short video clip capture (ideal for observing live traffic movement / macet).
   * Automatically fails over across top candidate cameras if a stream is offline or times out.
   */
  async captureUnifiedClip(
    options: UnifiedClipOptions
  ): Promise<UnifiedSnapshotResult> {
    const {
      query,
      lat,
      lng,
      regions,
      maxCandidates = 3,
      maxDistanceKm = 25,
      durationSeconds,
      width,
      refresh = false,
    } = options;

    const { candidates, matchStrategy, resolvedLocation, resolvedAddress } =
      await this.resolveUnifiedCandidates({
        query,
        lat,
        lng,
        regions,
        maxCandidates,
        maxDistanceKm,
        refresh,
        actionLabel: "capture a unified CCTV clip",
      });

    const attempts = candidates.slice(0, maxCandidates);
    const failedAttempts: UnifiedSnapshotAttemptFailure[] = [];

    for (const candidate of attempts) {
      try {
        const provider = getRegionProvider(candidate.region);
        const capture = await provider.captureClip(candidate, {
          durationSeconds,
          width,
        });

        return {
          camera: candidate,
          capture,
          matchStrategy,
          resolvedLocation,
          resolvedAddress,
          candidates: candidates.slice(0, 5).map(stripRaw),
          failedAttempts,
        };
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        failedAttempts.push({
          region: candidate.region,
          cameraId: candidate.id,
          cameraName: candidate.name,
          error: message,
        });
      }
    }

    const summary = failedAttempts
      .map((a) => `${a.region}/${a.cameraId} (${a.cameraName}): ${a.error}`)
      .join("; ");
    throw new BadGatewayError(
      `Failed to capture CCTV clip after trying ${failedAttempts.length} candidate(s): ${summary}`
    );
  }
}

export default new CctvService();
