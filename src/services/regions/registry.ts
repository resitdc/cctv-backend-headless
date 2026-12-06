import { RegionInfo } from "@dataTypes/cctv.types";
import { NotFoundError } from "@utils/errors";
import { IRegionProvider } from "./base/RegionProvider.interface";
import acehTengahRegionService from "./aceh-tengah";
import asahanRegionService from "./asahan";
import bandaAcehRegionService from "./banda-aceh";
import bandarLampungRegionService from "./bandar-lampung";
import bandungRegionService from "./bandung";
import bandungBaratRegionService from "./bandung-barat";
import bandungKabRegionService from "./bandung-kab";
import bangkaBelitungRegionService from "./bangka-belitung";
import bangkalanRegionService from "./bangkalan";
import bantenRegionService from "./banten";
import bantulRegionService from "./bantul";
import banyumasRegionService from "./banyumas";
import banyuwangiRegionService from "./banyuwangi";
import batamRegionService from "./batam";
import bbwsC3RegionService from "./bbws-c3";
import bbwsCitarumRegionService from "./bbws-citarum";
import bbwsSumatera8RegionService from "./bbws-sumatera-8";
import bekasiRegionService from "./bekasi";
import bengkuluRegionService from "./bengkulu";
import binaMargaNonTolRegionService from "./binamarga-nontol";
import bogorRegionService from "./bogor";
import bondowosoRegionService from "./bondowoso";
import boyolaliRegionService from "./boyolali";
import bpjtTolRegionService from "./bpjt-tol";
import bukittinggiRegionService from "./bukittinggi";
import bwsSumatera5RegionService from "./bws-sumatera-5";
import ciamisRegionService from "./ciamis";
import cianjurRegionService from "./cianjur";
import cimahiRegionService from "./cimahi";
import cirebonRegionService from "./cirebon";
import demakRegionService from "./demak";
import denpasarRegionService from "./denpasar";
import garutRegionService from "./garut";
import gresikRegionService from "./gresik";
import groboganRegionService from "./grobogan";
import indramayuRegionService from "./indramayu";
import jakartaRegionService from "./jakarta";
import jambiRegionService from "./jambi";
import jeparaRegionService from "./jepara";
import jombangRegionService from "./jombang";
import karanganyarRegionService from "./karanganyar";
import kebumenRegionService from "./kebumen";
import kediriRegionService from "./kediri";
import kendalRegionService from "./kendal";
import klatenRegionService from "./klaten";
import kuninganRegionService from "./kuningan";
import madiunRegionService from "./madiun";
import magelangRegionService from "./magelang";
import magetanRegionService from "./magetan";
import malangRegionService from "./malang";
import metroRegionService from "./metro";
import mojokertoKabRegionService from "./mojokerto-kab";
import nganjukRegionService from "./nganjuk";
import padangRegionService from "./padang";
import padangPanjangRegionService from "./padang-panjang";
import palembangRegionService from "./palembang";
import pekalonganRegionService from "./pekalongan";
import pekalonganKabRegionService from "./pekalongan-kab";
import pekanbaruRegionService from "./pekanbaru";
import pemalangRegionService from "./pemalang";
import pematangsiantarRegionService from "./pematangsiantar";
import pesisirSelatanRegionService from "./pesisir-selatan";
import ponorogoRegionService from "./ponorogo";
import pringsewuRegionService from "./pringsewu";
import purworejoRegionService from "./purworejo";
import rembangRegionService from "./rembang";
import salatigaRegionService from "./salatiga";
import sampangRegionService from "./sampang";
import semarangRegionService from "./semarang";
import situbondoRegionService from "./situbondo";
import solokRegionService from "./solok";
import sukabumiKabRegionService from "./sukabumi-kab";
import sukoharjoRegionService from "./sukoharjo";
import sumedangRegionService from "./sumedang";
import surakartaRegionService from "./surakarta";
import tangerangRegionService from "./tangerang";
import tangerangKabRegionService from "./tangerang-kab";
import tasikmalayaRegionService from "./tasikmalaya";
import tasikmalayaKabRegionService from "./tasikmalaya-kab";
import temanggungRegionService from "./temanggung";
import trenggalekRegionService from "./trenggalek";
import tubanRegionService from "./tuban";
import tulungagungRegionService from "./tulungagung";
import wonogiriRegionService from "./wonogiri";
import wonosoboRegionService from "./wonosobo";
import yogyakartaRegionService from "./yogyakarta";

const providers: IRegionProvider[] = [
  acehTengahRegionService,
  asahanRegionService,
  bandaAcehRegionService,
  bandarLampungRegionService,
  bandungRegionService,
  bandungBaratRegionService,
  bandungKabRegionService,
  bangkaBelitungRegionService,
  bangkalanRegionService,
  bantenRegionService,
  bantulRegionService,
  banyumasRegionService,
  banyuwangiRegionService,
  batamRegionService,
  bbwsC3RegionService,
  bbwsCitarumRegionService,
  bbwsSumatera8RegionService,
  bekasiRegionService,
  bengkuluRegionService,
  binaMargaNonTolRegionService,
  bogorRegionService,
  bondowosoRegionService,
  boyolaliRegionService,
  bpjtTolRegionService,
  bukittinggiRegionService,
  bwsSumatera5RegionService,
  ciamisRegionService,
  cianjurRegionService,
  cimahiRegionService,
  cirebonRegionService,
  demakRegionService,
  denpasarRegionService,
  garutRegionService,
  gresikRegionService,
  groboganRegionService,
  indramayuRegionService,
  jakartaRegionService,
  jambiRegionService,
  jeparaRegionService,
  jombangRegionService,
  karanganyarRegionService,
  kebumenRegionService,
  kediriRegionService,
  kendalRegionService,
  klatenRegionService,
  kuninganRegionService,
  madiunRegionService,
  magelangRegionService,
  magetanRegionService,
  malangRegionService,
  metroRegionService,
  mojokertoKabRegionService,
  nganjukRegionService,
  padangRegionService,
  padangPanjangRegionService,
  palembangRegionService,
  pekalonganRegionService,
  pekalonganKabRegionService,
  pekanbaruRegionService,
  pemalangRegionService,
  pematangsiantarRegionService,
  pesisirSelatanRegionService,
  ponorogoRegionService,
  pringsewuRegionService,
  purworejoRegionService,
  rembangRegionService,
  salatigaRegionService,
  sampangRegionService,
  semarangRegionService,
  situbondoRegionService,
  solokRegionService,
  sukabumiKabRegionService,
  sukoharjoRegionService,
  sumedangRegionService,
  surakartaRegionService,
  tangerangRegionService,
  tangerangKabRegionService,
  tasikmalayaRegionService,
  tasikmalayaKabRegionService,
  temanggungRegionService,
  trenggalekRegionService,
  tubanRegionService,
  tulungagungRegionService,
  wonogiriRegionService,
  wonosoboRegionService,
  yogyakartaRegionService,
];

const providerMap = new Map<string, IRegionProvider>(
  providers.map((provider) => [provider.regionCode.toLowerCase(), provider])
);

// Convenience aliases for region URLs while keeping canonical listRegions() clean.
providerMap.set("kabupaten-aceh-tengah", acehTengahRegionService);
providerMap.set("kab-aceh-tengah", acehTengahRegionService);
providerMap.set("acehtengah", acehTengahRegionService);
providerMap.set("takengon", acehTengahRegionService);
providerMap.set("pematang", acehTengahRegionService);
providerMap.set("gayo", acehTengahRegionService);
providerMap.set("atg", acehTengahRegionService);
providerMap.set("kabupaten-asahan", asahanRegionService);
providerMap.set("kab-asahan", asahanRegionService);
providerMap.set("kisaran", asahanRegionService);
providerMap.set("ash", asahanRegionService);
providerMap.set("kota-banda-aceh", bandaAcehRegionService);
providerMap.set("bandaaceh", bandaAcehRegionService);
providerMap.set("kota-bandaaceh", bandaAcehRegionService);
providerMap.set("bna", bandaAcehRegionService);
providerMap.set("btj", bandaAcehRegionService);
providerMap.set("bandarlampung", bandarLampungRegionService);
providerMap.set("kota-bandar-lampung", bandarLampungRegionService);
providerMap.set("kota-bandarlampung", bandarLampungRegionService);
providerMap.set("bdl", bandarLampungRegionService);
providerMap.set("tanjung-karang", bandarLampungRegionService);
providerMap.set("tanjungkarang", bandarLampungRegionService);
providerMap.set("kabupaten-bandung-barat", bandungBaratRegionService);
providerMap.set("kbb", bandungBaratRegionService);
providerMap.set("kabupaten-bandung", bandungKabRegionService);
providerMap.set("kab-bandung", bandungKabRegionService);
providerMap.set("babel", bangkaBelitungRegionService);
providerMap.set("bws-babel", bangkaBelitungRegionService);
providerMap.set("pangkalpinang", bangkaBelitungRegionService);
providerMap.set("kota-pangkalpinang", bangkaBelitungRegionService);
providerMap.set("pkp", bangkaBelitungRegionService);
providerMap.set("bangka", bangkaBelitungRegionService);
providerMap.set("kabupaten-bangka", bangkaBelitungRegionService);
providerMap.set("bangka-barat", bangkaBelitungRegionService);
providerMap.set("bangka-tengah", bangkaBelitungRegionService);
providerMap.set("bangka-selatan", bangkaBelitungRegionService);
providerMap.set("sungailiat", bangkaBelitungRegionService);
providerMap.set("koba", bangkaBelitungRegionService);
providerMap.set("toboali", bangkaBelitungRegionService);
providerMap.set("mentok", bangkaBelitungRegionService);
providerMap.set("muntok", bangkaBelitungRegionService);
providerMap.set("kabupaten-bangkalan", bangkalanRegionService);
providerMap.set("kab-bangkalan", bangkalanRegionService);
providerMap.set("bkl", bangkalanRegionService);
providerMap.set("provinsi-banten", bantenRegionService);
providerMap.set("bantenprov", bantenRegionService);
providerMap.set("serang", bantenRegionService);
providerMap.set("kota-serang", bantenRegionService);
providerMap.set("kabupaten-serang", bantenRegionService);
providerMap.set("lebak", bantenRegionService);
providerMap.set("kabupaten-lebak", bantenRegionService);
providerMap.set("rangkasbitung", bantenRegionService);
providerMap.set("kp3b", bantenRegionService);
providerMap.set("kabupaten-bantul", bantulRegionService);
providerMap.set("kab-bantul", bantulRegionService);
providerMap.set("btl", bantulRegionService);
providerMap.set("kabupaten-banyumas", banyumasRegionService);
providerMap.set("kab-banyumas", banyumasRegionService);
providerMap.set("bms", banyumasRegionService);
providerMap.set("purwokerto", banyumasRegionService);
providerMap.set("kabupaten-banyuwangi", banyuwangiRegionService);
providerMap.set("kab-banyuwangi", banyuwangiRegionService);
providerMap.set("bwi", banyuwangiRegionService);
providerMap.set("ketapang", banyuwangiRegionService);
providerMap.set("genteng", banyuwangiRegionService);
providerMap.set("rogojampi", banyuwangiRegionService);
providerMap.set("muncar", banyuwangiRegionService);
providerMap.set("kota-batam", batamRegionService);
providerMap.set("btm", batamRegionService);
providerMap.set("bth", batamRegionService);
providerMap.set("ciujung", bbwsC3RegionService);
providerMap.set("cidanau", bbwsC3RegionService);
providerMap.set("cidurian", bbwsC3RegionService);
providerMap.set("pandeglang", bbwsC3RegionService);
providerMap.set("kabupaten-pandeglang", bbwsC3RegionService);
providerMap.set("pamarayan", bbwsC3RegionService);
providerMap.set("citarum", bbwsCitarumRegionService);
providerMap.set("ffws-citarum", bbwsCitarumRegionService);
providerMap.set("cipunagara", bbwsCitarumRegionService);
providerMap.set("subang", bbwsCitarumRegionService);
providerMap.set("kabupaten-subang", bbwsCitarumRegionService);
providerMap.set("kab-subang", bbwsCitarumRegionService);
providerMap.set("bbws-sum8", bbwsSumatera8RegionService);
providerMap.set("sumatera-selatan", bbwsSumatera8RegionService);
providerMap.set("sumsel", bbwsSumatera8RegionService);
providerMap.set("kepahiang", bbwsSumatera8RegionService);
providerMap.set("kabupaten-kepahiang", bbwsSumatera8RegionService);
providerMap.set("empat-lawang", bbwsSumatera8RegionService);
providerMap.set("kabupaten-empat-lawang", bbwsSumatera8RegionService);
providerMap.set("oku-selatan", bbwsSumatera8RegionService);
providerMap.set("musi-rawas-utara", bbwsSumatera8RegionService);
providerMap.set("kota-bekasi", bekasiRegionService);
providerMap.set("kota-bengkulu", bengkuluRegionService);
providerMap.set("bgl", bengkuluRegionService);
providerMap.set("bku", bengkuluRegionService);
providerMap.set("binamarga", binaMargaNonTolRegionService);
providerMap.set("nontol", binaMargaNonTolRegionService);
providerMap.set("jalan-nasional", binaMargaNonTolRegionService);
providerMap.set("kemenhub", binaMargaNonTolRegionService);
providerMap.set("mitradarat", binaMargaNonTolRegionService);
providerMap.set("kota-bogor", bogorRegionService);
providerMap.set("kabupaten-bondowoso", bondowosoRegionService);
providerMap.set("kab-bondowoso", bondowosoRegionService);
providerMap.set("bws", bondowosoRegionService);
providerMap.set("kabupaten-boyolali", boyolaliRegionService);
providerMap.set("kab-boyolali", boyolaliRegionService);
providerMap.set("byl", boyolaliRegionService);
providerMap.set("tol", bpjtTolRegionService);
providerMap.set("jalan-tol", bpjtTolRegionService);
providerMap.set("bpjt", bpjtTolRegionService);
providerMap.set("trans-sumatera", bpjtTolRegionService);
providerMap.set("trans-jawa", bpjtTolRegionService);
providerMap.set("kota-bukittinggi", bukittinggiRegionService);
providerMap.set("bkt", bukittinggiRegionService);
providerMap.set("bws-sum5", bwsSumatera5RegionService);
providerMap.set("padang-pariaman", bwsSumatera5RegionService);
providerMap.set("kabupaten-padang-pariaman", bwsSumatera5RegionService);
providerMap.set("kab-padang-pariaman", bwsSumatera5RegionService);
providerMap.set("batang-anai", bwsSumatera5RegionService);
providerMap.set("kabupaten-ciamis", ciamisRegionService);
providerMap.set("kab-ciamis", ciamisRegionService);
providerMap.set("kabupaten-cianjur", cianjurRegionService);
providerMap.set("kota-cimahi", cimahiRegionService);
providerMap.set("kota-cirebon", cirebonRegionService);
providerMap.set("kabupaten-demak", demakRegionService);
providerMap.set("kab-demak", demakRegionService);
providerMap.set("dmk", demakRegionService);
providerMap.set("kota-denpasar", denpasarRegionService);
providerMap.set("dps", denpasarRegionService);
providerMap.set("bali", denpasarRegionService);
providerMap.set("kabupaten-garut", garutRegionService);
providerMap.set("kab-garut", garutRegionService);
providerMap.set("kabupaten-gresik", gresikRegionService);
providerMap.set("kab-gresik", gresikRegionService);
providerMap.set("kabupaten-grobogan", groboganRegionService);
providerMap.set("kab-grobogan", groboganRegionService);
providerMap.set("grb", groboganRegionService);
providerMap.set("purwodadi", groboganRegionService);
providerMap.set("kabupaten-indramayu", indramayuRegionService);
providerMap.set("kab-indramayu", indramayuRegionService);
providerMap.set("imy", indramayuRegionService);
providerMap.set("kota-jambi", jambiRegionService);
providerMap.set("jmb", jambiRegionService);
providerMap.set("djb", jambiRegionService);
providerMap.set("kabupaten-jepara", jeparaRegionService);
providerMap.set("kab-jepara", jeparaRegionService);
providerMap.set("jpr", jeparaRegionService);
providerMap.set("kabupaten-jombang", jombangRegionService);
providerMap.set("kab-jombang", jombangRegionService);
providerMap.set("jbg", jombangRegionService);
providerMap.set("kabupaten-karanganyar", karanganyarRegionService);
providerMap.set("kab-karanganyar", karanganyarRegionService);
providerMap.set("kra", karanganyarRegionService);
providerMap.set("kabupaten-kebumen", kebumenRegionService);
providerMap.set("kab-kebumen", kebumenRegionService);
providerMap.set("kbm", kebumenRegionService);
providerMap.set("kota-kediri", kediriRegionService);
providerMap.set("kdr", kediriRegionService);
providerMap.set("kabupaten-kendal", kendalRegionService);
providerMap.set("kab-kendal", kendalRegionService);
providerMap.set("kdl", kendalRegionService);
providerMap.set("kabupaten-klaten", klatenRegionService);
providerMap.set("kab-klaten", klatenRegionService);
providerMap.set("klt", klatenRegionService);
providerMap.set("kabupaten-kuningan", kuninganRegionService);
providerMap.set("kab-kuningan", kuninganRegionService);
providerMap.set("kota-madiun", madiunRegionService);
providerMap.set("mdn", madiunRegionService);
providerMap.set("kota-magelang", magelangRegionService);
providerMap.set("mgl", magelangRegionService);
providerMap.set("kabupaten-magetan", magetanRegionService);
providerMap.set("kab-magetan", magetanRegionService);
providerMap.set("mgt", magetanRegionService);
providerMap.set("sarangan", magetanRegionService);
providerMap.set("kota-malang", malangRegionService);
providerMap.set("mlg", malangRegionService);
providerMap.set("kota-metro", metroRegionService);
providerMap.set("mtr", metroRegionService);
providerMap.set("kabupaten-mojokerto", mojokertoKabRegionService);
providerMap.set("kab-mojokerto", mojokertoKabRegionService);
providerMap.set("mojokerto", mojokertoKabRegionService);
providerMap.set("kabupaten-nganjuk", nganjukRegionService);
providerMap.set("kab-nganjuk", nganjukRegionService);
providerMap.set("ngk", nganjukRegionService);
providerMap.set("kota-padang", padangRegionService);
providerMap.set("pdg", padangRegionService);
providerMap.set("padangpanjang", padangPanjangRegionService);
providerMap.set("kota-padang-panjang", padangPanjangRegionService);
providerMap.set("kota-padangpanjang", padangPanjangRegionService);
providerMap.set("ppj", padangPanjangRegionService);
providerMap.set("kota-palembang", palembangRegionService);
providerMap.set("plg", palembangRegionService);
providerMap.set("plm", palembangRegionService);
providerMap.set("kota-pekalongan", pekalonganRegionService);
providerMap.set("pkl", pekalonganRegionService);
providerMap.set("kabupaten-pekalongan", pekalonganKabRegionService);
providerMap.set("kab-pekalongan", pekalonganKabRegionService);
providerMap.set("kajen", pekalonganKabRegionService);
providerMap.set("kota-pekanbaru", pekanbaruRegionService);
providerMap.set("pku", pekanbaruRegionService);
providerMap.set("kabupaten-pemalang", pemalangRegionService);
providerMap.set("kab-pemalang", pemalangRegionService);
providerMap.set("pml", pemalangRegionService);
providerMap.set("kota-pematangsiantar", pematangsiantarRegionService);
providerMap.set("siantar", pematangsiantarRegionService);
providerMap.set("kota-siantar", pematangsiantarRegionService);
providerMap.set("pms", pematangsiantarRegionService);
providerMap.set("kabupaten-pesisir-selatan", pesisirSelatanRegionService);
providerMap.set("kab-pesisir-selatan", pesisirSelatanRegionService);
providerMap.set("pessel", pesisirSelatanRegionService);
providerMap.set("painan", pesisirSelatanRegionService);
providerMap.set("kabupaten-ponorogo", ponorogoRegionService);
providerMap.set("kab-ponorogo", ponorogoRegionService);
providerMap.set("prg", ponorogoRegionService);
providerMap.set("kabupaten-pringsewu", pringsewuRegionService);
providerMap.set("kab-pringsewu", pringsewuRegionService);
providerMap.set("psw", pringsewuRegionService);
providerMap.set("kabupaten-purworejo", purworejoRegionService);
providerMap.set("kab-purworejo", purworejoRegionService);
providerMap.set("pwr", purworejoRegionService);
providerMap.set("kabupaten-rembang", rembangRegionService);
providerMap.set("kab-rembang", rembangRegionService);
providerMap.set("rbg", rembangRegionService);
providerMap.set("lasem", rembangRegionService);
providerMap.set("sarang", rembangRegionService);
providerMap.set("kota-salatiga", salatigaRegionService);
providerMap.set("slg", salatigaRegionService);
providerMap.set("kabupaten-sampang", sampangRegionService);
providerMap.set("kab-sampang", sampangRegionService);
providerMap.set("spg", sampangRegionService);
providerMap.set("kota-semarang", semarangRegionService);
providerMap.set("smg", semarangRegionService);
providerMap.set("kabupaten-situbondo", situbondoRegionService);
providerMap.set("kab-situbondo", situbondoRegionService);
providerMap.set("stb", situbondoRegionService);
providerMap.set("kota-solok", solokRegionService);
providerMap.set("slk", solokRegionService);
providerMap.set("kabupaten-sukabumi", sukabumiKabRegionService);
providerMap.set("sukabumi", sukabumiKabRegionService);
providerMap.set("kabupaten-sukoharjo", sukoharjoRegionService);
providerMap.set("kab-sukoharjo", sukoharjoRegionService);
providerMap.set("skh", sukoharjoRegionService);
providerMap.set("kabupaten-sumedang", sumedangRegionService);
providerMap.set("kota-surakarta", surakartaRegionService);
providerMap.set("solo", surakartaRegionService);
providerMap.set("kota-solo", surakartaRegionService);
providerMap.set("ska", surakartaRegionService);
providerMap.set("kota-tangerang", tangerangRegionService);
providerMap.set("kabupaten-tangerang", tangerangKabRegionService);
providerMap.set("kota-tasikmalaya", tasikmalayaRegionService);
providerMap.set("tasik", tasikmalayaRegionService);
providerMap.set("kabupaten-tasikmalaya", tasikmalayaKabRegionService);
providerMap.set("tasik-kab", tasikmalayaKabRegionService);
providerMap.set("kabupaten-temanggung", temanggungRegionService);
providerMap.set("kab-temanggung", temanggungRegionService);
providerMap.set("tmg", temanggungRegionService);
providerMap.set("citywatch-temanggung", temanggungRegionService);
providerMap.set("parakan", temanggungRegionService);
providerMap.set("ngadirejo", temanggungRegionService);
providerMap.set("kabupaten-trenggalek", trenggalekRegionService);
providerMap.set("kab-trenggalek", trenggalekRegionService);
providerMap.set("tgx", trenggalekRegionService);
providerMap.set("kabupaten-tuban", tubanRegionService);
providerMap.set("kab-tuban", tubanRegionService);
providerMap.set("tbn", tubanRegionService);
providerMap.set("kabupaten-tulungagung", tulungagungRegionService);
providerMap.set("kab-tulungagung", tulungagungRegionService);
providerMap.set("tlg", tulungagungRegionService);
providerMap.set("kabupaten-wonogiri", wonogiriRegionService);
providerMap.set("kab-wonogiri", wonogiriRegionService);
providerMap.set("wng", wonogiriRegionService);
providerMap.set("kabupaten-wonosobo", wonosoboRegionService);
providerMap.set("kab-wonosobo", wonosoboRegionService);
providerMap.set("wsb", wonosoboRegionService);
providerMap.set("kota-yogyakarta", yogyakartaRegionService);
providerMap.set("jogja", yogyakartaRegionService);
providerMap.set("kota-jogja", yogyakartaRegionService);
providerMap.set("yogya", yogyakartaRegionService);
providerMap.set("jogjakota", yogyakartaRegionService);
providerMap.set("yk", yogyakartaRegionService);

export const getRegionProvider = (regionCode: string): IRegionProvider => {
  const normalized = regionCode.trim().toLowerCase();
  const provider = providerMap.get(normalized);

  if (!provider) {
    const available = Array.from(providerMap.keys()).join(", ");
    throw new NotFoundError(
      `Region '${regionCode}' is not supported. Available regions: ${available}`
    );
  }

  return provider;
};

export const listRegionProviders = (): RegionInfo[] => {
  return providers.map((provider) => provider.getRegionInfo());
};

export const listAllRegionProviders = (): IRegionProvider[] => {
  return [...providers];
};

export const resolveRegionProviders = (
  regionFilters?: string[]
): IRegionProvider[] => {
  if (!regionFilters || regionFilters.length === 0) {
    return [...providers];
  }

  const unique = new Map<string, IRegionProvider>();
  for (const rawRegion of regionFilters) {
    const trimmed = rawRegion.trim();
    if (!trimmed) continue;
    const provider = getRegionProvider(trimmed);
    unique.set(provider.regionCode, provider);
  }

  return Array.from(unique.values());
};

export const REGION_ALIASES: Record<string, string[]> = {
  "aceh-tengah": [
    "aceh tengah",
    "kabupaten aceh tengah",
    "kab aceh tengah",
    "acehtengah",
    "takengon",
    "pematang",
    "gayo",
    "laut tawar",
    "paya ilang",
    "atg",
  ],
  asahan: [
    "asahan",
    "kabupaten asahan",
    "kab asahan",
    "kisaran",
    "ash",
    "simpang bunut",
    "simpang kawat",
  ],
  "banda-aceh": [
    "banda aceh",
    "kota banda aceh",
    "bandaaceh",
    "bna",
    "btj",
    "baiturrahman",
    "beurawe",
    "peunayong",
    "lampineung",
    "ulee lheue",
    "bustanussalatin",
    "kuta alam",
    "simpang lima banda aceh",
  ],
  "bandar-lampung": [
    "bandar lampung",
    "kota bandar lampung",
    "bandarlampung",
    "bdl",
    "tanjung karang",
    "teluk betung",
    "kedaton",
    "sukarame",
    "rajabasa",
    "way halim",
    "kemiling",
    "panjang",
  ],
  bandung: ["bandung", "kota bandung", "bdg"],
  "bandung-barat": [
    "bandung barat",
    "kabupaten bandung barat",
    "kab bandung barat",
    "kbb",
    "lembang",
    "padalarang",
  ],
  "bandung-kab": [
    "kabupaten bandung",
    "kab bandung",
    "soreang",
    "banjaran",
    "dayeuhkolot",
    "majalaya",
    "ciwidey",
    "cileunyi",
  ],
  "bangka-belitung": [
    "bangka belitung",
    "kepulauan bangka belitung",
    "babel",
    "bws babel",
    "pangkalpinang",
    "kota pangkalpinang",
    "pkp",
    "bangka",
    "kabupaten bangka",
    "bangka barat",
    "bangka tengah",
    "bangka selatan",
    "sungailiat",
    "koba",
    "toboali",
    "mentok",
    "muntok",
    "rangkui",
    "kace",
    "namang",
    "perlang",
    "mapur",
    "tepus",
  ],
  bangkalan: [
    "bangkalan",
    "kabupaten bangkalan",
    "kab bangkalan",
    "bkl",
    "suramadu",
    "kamal",
    "socah",
    "burneh",
  ],
  banten: [
    "banten",
    "provinsi banten",
    "bantenprov",
    "serang",
    "kota serang",
    "kabupaten serang",
    "lebak",
    "kabupaten lebak",
    "rangkasbitung",
    "kp3b",
    "pal lima",
  ],
  bantul: [
    "bantul",
    "kabupaten bantul",
    "kab bantul",
    "btl",
    "parangtritis",
    "kasihan",
    "sewon",
    "banguntapan",
    "imogiri",
    "srandakan",
  ],
  banyumas: [
    "banyumas",
    "kabupaten banyumas",
    "kab banyumas",
    "bms",
    "purwokerto",
    "sokaraja",
    "ajibarang",
    "baturraden",
    "wangon",
  ],
  banyuwangi: [
    "banyuwangi",
    "kabupaten banyuwangi",
    "kab banyuwangi",
    "bwi",
    "ketapang",
    "pelabuhan ketapang",
    "genteng",
    "rogojampi",
    "muncar",
    "kalibaru",
    "glagah",
    "srono",
    "wongsorejo",
  ],
  batam: [
    "batam",
    "kota batam",
    "btm",
    "bth",
    "batam center",
    "engku putri",
    "nagoya",
    "sekupang",
    "batu aji",
    "barelang",
  ],
  "bbws-c3": [
    "bbws c3",
    "ciujung",
    "cidanau",
    "cidurian",
    "pandeglang",
    "kabupaten pandeglang",
    "pamarayan",
    "bendung pamarayan",
    "bojong manik",
    "cisimeut",
    "peusar",
    "jembatan cimake",
  ],
  "bbws-citarum": [
    "bbws citarum",
    "ffws citarum",
    "citarum",
    "cipunagara",
    "subang",
    "kabupaten subang",
    "kab subang",
    "sapan",
    "kamasan",
  ],
  "bbws-sumatera-8": [
    "bbws sumatera 8",
    "bbws sumatera viii",
    "bbws sum8",
    "sumatera selatan",
    "sumsel",
    "kepahiang",
    "kabupaten kepahiang",
    "empat lawang",
    "kabupaten empat lawang",
    "oku selatan",
    "musi rawas utara",
    "sungai musi",
    "das musi",
    "sungai komering",
    "sungai padang",
    "muara tiku",
    "buluh cawang",
    "damarpura",
  ],
  bekasi: ["bekasi", "kota bekasi", "bks"],
  bengkulu: [
    "bengkulu",
    "kota bengkulu",
    "bgl",
    "bku",
    "pantai panjang",
    "anggut",
    "simpang lima bengkulu",
    "pasar minggu bengkulu",
    "fatmawati bengkulu",
    "dprd bengkulu",
  ],
  "binamarga-nontol": [
    "binamarga",
    "bina marga",
    "non tol",
    "jalan nasional",
    "kemenhub",
    "mitradarat",
    "gilimanuk",
    "jembrana",
    "pelabuhan gilimanuk",
  ],
  bogor: ["bogor", "kota bogor", "bgr"],
  bondowoso: [
    "bondowoso",
    "kabupaten bondowoso",
    "kab bondowoso",
    "bws",
    "tamanan",
    "wringin",
    "ijen bondowoso",
  ],
  boyolali: [
    "boyolali",
    "kabupaten boyolali",
    "kab boyolali",
    "byl",
    "selo",
    "ampel",
    "cepogo",
    "simo",
  ],
  "bpjt-tol": [
    "tol",
    "jalan tol",
    "bpjt",
    "trans sumatera",
    "trans jawa",
    "palindra",
    "bakauheni",
    "terbanggi besar",
    "pekanbaru dumai",
    "kuala tanjung",
    "tebing tinggi",
    "pejagan pemalang",
    "serpong balaraja",
    "bocimi",
    "cibitung cilincing",
  ],
  bukittinggi: [
    "bukittinggi",
    "kota bukittinggi",
    "bukit tinggi",
    "bkt",
    "jam gadang",
    "pasar banto",
    "mandiangin",
    "birugo",
    "gaduik",
    "banto laweh",
  ],
  "bws-sumatera-5": [
    "bws sumatera 5",
    "bws sumatera v",
    "bws sum5",
    "padang pariaman",
    "kabupaten padang pariaman",
    "kab padang pariaman",
    "batang anai",
    "air dingin",
    "batang kuranji",
    "batang lembang",
  ],
  ciamis: ["ciamis", "kabupaten ciamis", "kab ciamis", "cms"],
  cianjur: [
    "cianjur",
    "kabupaten cianjur",
    "kab cianjur",
    "cipanas",
    "ciranjang",
    "cjr",
  ],
  cimahi: ["cimahi", "kota cimahi", "cmh"],
  cirebon: ["cirebon", "kota cirebon", "crb"],
  demak: [
    "demak",
    "kabupaten demak",
    "kab demak",
    "dmk",
    "mranggen",
    "sayung",
    "bonang",
    "karanganyar demak",
    "guntur",
    "wedung",
  ],
  denpasar: [
    "denpasar",
    "kota denpasar",
    "dps",
    "bali",
    "sanur",
    "renon",
    "teuku umar",
    "gatot subroto denpasar",
    "sesetan",
    "pemogan",
  ],
  garut: [
    "garut",
    "kabupaten garut",
    "kab garut",
    "grt",
    "tarogong",
    "limbangan",
    "malangbong",
    "kadungora",
  ],
  gresik: [
    "gresik",
    "kabupaten gresik",
    "kab gresik",
    "gsk",
    "menganti",
    "manyar",
    "kebomas",
    "driyorejo",
    "duduksampeyan",
  ],
  grobogan: [
    "grobogan",
    "kabupaten grobogan",
    "kab grobogan",
    "grb",
    "purwodadi",
    "gubug",
    "godong",
    "wirosari",
  ],
  indramayu: [
    "indramayu",
    "kabupaten indramayu",
    "kab indramayu",
    "imy",
    "jatibarang",
    "karangampel",
    "patrol",
    "haurgeulis",
    "losarang",
  ],
  jakarta: [
    "jakarta",
    "dki jakarta",
    "jkt",
    "jakarta pusat",
    "jakarta barat",
    "jakarta selatan",
    "jakarta timur",
    "jakarta utara",
    "jakpus",
    "jakbar",
    "jaksel",
    "jaktim",
    "jakut",
  ],
  jambi: [
    "jambi",
    "kota jambi",
    "jmb",
    "djb",
    "tugu keris",
    "siginjai",
    "telanaipura",
    "simpang bi",
    "mayang",
    "nurdin",
  ],
  jepara: ["jepara", "kabupaten jepara", "kab jepara", "jpr", "bangsri", "tahunan"],
  jombang: [
    "jombang",
    "kabupaten jombang",
    "kab jombang",
    "jbg",
    "mojoagung",
    "peterongan",
    "ploso",
  ],
  karanganyar: [
    "karanganyar",
    "kabupaten karanganyar",
    "kab karanganyar",
    "kra",
    "colomadu",
    "tawangmangu",
    "palur",
    "jaten",
  ],
  kebumen: [
    "kebumen",
    "kabupaten kebumen",
    "kab kebumen",
    "kbm",
    "gombong",
    "karanganyar kebumen",
    "kutowinangun",
  ],
  kediri: ["kediri", "kota kediri", "kdr"],
  kendal: [
    "kendal",
    "kabupaten kendal",
    "kab kendal",
    "kdl",
    "kaliwungu",
    "weleri",
    "cepiring",
    "boja",
  ],
  klaten: [
    "klaten",
    "kabupaten klaten",
    "kab klaten",
    "klt",
    "delanggu",
    "pedan",
  ],
  kuningan: ["kuningan", "kabupaten kuningan", "kab kuningan", "kng"],
  madiun: [
    "madiun",
    "kota madiun",
    "mdn",
    "pahlawan madiun",
    "alun alun madiun",
    "tean",
    "tugu madiun",
  ],
  magelang: [
    "magelang",
    "kota magelang",
    "mgl",
    "tuguran",
    "cacaban",
    "tidar",
  ],
  magetan: [
    "magetan",
    "kabupaten magetan",
    "kab magetan",
    "mgt",
    "sarangan",
    "telaga sarangan",
    "plaosan",
    "panekan",
    "maospati",
  ],
  malang: [
    "malang",
    "kota malang",
    "mlg",
    "blimbing",
    "klojen",
    "lowokwaru",
    "sukun",
    "kedungkandang",
  ],
  metro: [
    "metro",
    "kota metro",
    "metro lampung",
    "mtr",
    "tejo agung",
    "dam raman",
    "hadimulyo",
    "yosodadi",
    "imopuro",
  ],
  "mojokerto-kab": [
    "mojokerto",
    "kabupaten mojokerto",
    "kab mojokerto",
    "mjk",
    "pacet",
    "trawas",
    "mojosari",
    "sooko",
    "trowulan",
  ],
  nganjuk: [
    "nganjuk",
    "kabupaten nganjuk",
    "kab nganjuk",
    "ngk",
    "kertosono",
    "baron",
    "warujayeng",
    "tanjunganom",
    "prambon",
  ],
  padang: [
    "padang",
    "kota padang",
    "pdg",
    "pasar alai",
    "nanggalo",
    "ulak karang",
    "bandar buat",
    "plaza andalas",
    "pemancungan",
  ],
  "padang-panjang": [
    "padang panjang",
    "kota padang panjang",
    "padangpanjang",
    "ppj",
    "ekor lubuk",
    "kacang kayu",
    "serambi mekkah",
  ],
  palembang: [
    "palembang",
    "kota palembang",
    "plg",
    "plm",
    "ampera",
    "kuto besak",
    "kambang iwak",
    "punti kayu",
    "cinde",
    "jakabaring",
    "seberang ulu",
    "ilir",
  ],
  pekalongan: ["pekalongan", "kota pekalongan", "pkl"],
  "pekalongan-kab": [
    "kabupaten pekalongan",
    "kab pekalongan",
    "kajen",
    "bojong",
    "wiradesa",
    "kedungwuni",
  ],
  pekanbaru: [
    "pekanbaru",
    "kota pekanbaru",
    "pekan baru",
    "pku",
    "sudirman pekanbaru",
    "tuanku tambusai",
    "panam",
    "marpoyan",
    "rumbai",
    "sukajadi pekanbaru",
    "harapan raya",
  ],
  pemalang: [
    "pemalang",
    "kabupaten pemalang",
    "kab pemalang",
    "pml",
    "comal",
    "randudongkal",
    "petarukan",
  ],
  pematangsiantar: [
    "pematangsiantar",
    "kota pematangsiantar",
    "pematang siantar",
    "siantar",
    "kota siantar",
    "pms",
    "pasar horas",
    "rambung merah",
  ],
  "pesisir-selatan": [
    "pesisir selatan",
    "kabupaten pesisir selatan",
    "kab pesisir selatan",
    "pessel",
    "painan",
    "carocok",
    "pantai carocok",
  ],
  ponorogo: [
    "ponorogo",
    "kabupaten ponorogo",
    "kab ponorogo",
    "prg",
    "mlilir",
    "ngepos",
  ],
  pringsewu: [
    "pringsewu",
    "kabupaten pringsewu",
    "kab pringsewu",
    "psw",
    "gadingrejo",
    "gading rejo",
    "tugu gajah",
    "jembatan sekampung",
  ],
  purworejo: [
    "purworejo",
    "kabupaten purworejo",
    "kab purworejo",
    "pwr",
    "kutoarjo",
    "bayan",
    "bagelen",
    "bener",
  ],
  rembang: [
    "rembang",
    "kabupaten rembang",
    "kab rembang",
    "rbg",
    "lasem",
    "sarang",
    "kragan",
    "kaliori",
    "pentungan",
    "celangapan",
  ],
  salatiga: ["salatiga", "kota salatiga", "slg", "tingkir", "sidorejo"],
  sampang: [
    "sampang",
    "kabupaten sampang",
    "kab sampang",
    "spg",
    "ketapang sampang",
    "torjun",
    "camplong",
  ],
  semarang: [
    "semarang",
    "kota semarang",
    "smg",
    "simpang lima",
    "pandanaran",
    "tugu muda",
    "tembalang",
    "banyumanik",
    "ngaliyan",
    "pedurungan",
  ],
  situbondo: [
    "situbondo",
    "kabupaten situbondo",
    "kab situbondo",
    "stb",
    "besuki",
    "panarukan",
    "asembagus",
  ],
  solok: [
    "solok",
    "kota solok",
    "slk",
    "simpang surya",
    "selayo",
    "rumbio",
    "laing",
    "pandan ujung",
  ],
  sumedang: ["sumedang", "kabupaten sumedang", "kab sumedang", "jatinangor"],
  surakarta: [
    "surakarta",
    "kota surakarta",
    "solo",
    "kota solo",
    "ska",
    "manahan",
    "jebres",
    "laweyan",
    "banjarsari",
    "balapan",
  ],
  "sukabumi-kab": [
    "sukabumi",
    "kabupaten sukabumi",
    "kab sukabumi",
    "cibadak",
    "cisaat",
    "pelabuhanratu",
    "palabuhanratu",
  ],
  sukoharjo: [
    "sukoharjo",
    "kabupaten sukoharjo",
    "kab sukoharjo",
    "skh",
    "kartasura",
    "solo baru",
    "solobaru",
    "grogol",
    "baki",
    "mojolaban",
  ],
  tangerang: ["tangerang", "kota tangerang", "tng"],
  "tangerang-kab": [
    "kabupaten tangerang",
    "kab tangerang",
    "tigaraksa",
    "cikupa",
    "balaraja",
  ],
  tasikmalaya: ["tasikmalaya", "kota tasikmalaya", "tasik"],
  "tasikmalaya-kab": [
    "kabupaten tasikmalaya",
    "kab tasikmalaya",
    "tasik kab",
    "singaparna",
  ],
  temanggung: [
    "temanggung",
    "kabupaten temanggung",
    "kab temanggung",
    "tmg",
    "parakan",
    "ngadirejo",
    "kranggan",
    "pringsurat",
    "kaloran",
    "kedu",
  ],
  trenggalek: [
    "trenggalek",
    "kabupaten trenggalek",
    "kab trenggalek",
    "tgx",
    "panggul",
    "munjungan",
  ],
  tuban: [
    "tuban",
    "kabupaten tuban",
    "kab tuban",
    "tbn",
    "jenu",
    "palang",
    "merakurak",
    "semanding",
  ],
  tulungagung: [
    "tulungagung",
    "kabupaten tulungagung",
    "kab tulungagung",
    "tlg",
    "ngunut",
    "lembupeteng",
    "kedungwaru",
    "boyolangu",
  ],
  wonogiri: [
    "wonogiri",
    "kabupaten wonogiri",
    "kab wonogiri",
    "wng",
    "baturetno",
    "pracimantoro",
    "selogiri",
  ],
  wonosobo: [
    "wonosobo",
    "kabupaten wonosobo",
    "kab wonosobo",
    "wsb",
    "dieng",
    "kertek",
    "leksono",
    "sapuran",
    "selomerto",
  ],
  yogyakarta: [
    "yogyakarta",
    "kota yogyakarta",
    "jogja",
    "kota jogja",
    "yogya",
    "jogjakota",
    "yk",
    "malioboro",
    "tugu jogja",
    "kotabaru",
    "prawirotaman",
    "gondokusuman",
  ],
};
