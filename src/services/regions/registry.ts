import { RegionInfo } from "@dataTypes/cctv.types";
import { NotFoundError } from "@utils/errors";
import { IRegionProvider } from "./base/RegionProvider.interface";
import bandungRegionService from "./bandung";
import bandungBaratRegionService from "./bandung-barat";
import bogorRegionService from "./bogor";
import jakartaRegionService from "./jakarta";
import sumedangRegionService from "./sumedang";
import tangerangKabRegionService from "./tangerang-kab";
import tasikmalayaRegionService from "./tasikmalaya";
import tasikmalayaKabRegionService from "./tasikmalaya-kab";

const providers: IRegionProvider[] = [
  bandungRegionService,
  bandungBaratRegionService,
  bogorRegionService,
  jakartaRegionService,
  sumedangRegionService,
  tangerangKabRegionService,
  tasikmalayaRegionService,
  tasikmalayaKabRegionService,
];

const providerMap = new Map<string, IRegionProvider>(
  providers.map((provider) => [provider.regionCode.toLowerCase(), provider])
);

// Convenience aliases for region URLs while keeping canonical listRegions() clean.
providerMap.set("kabupaten-bandung-barat", bandungBaratRegionService);
providerMap.set("kbb", bandungBaratRegionService);
providerMap.set("kota-bogor", bogorRegionService);
providerMap.set("kabupaten-sumedang", sumedangRegionService);
providerMap.set("kabupaten-tangerang", tangerangKabRegionService);
providerMap.set("kota-tasikmalaya", tasikmalayaRegionService);
providerMap.set("tasik", tasikmalayaRegionService);
providerMap.set("kabupaten-tasikmalaya", tasikmalayaKabRegionService);
providerMap.set("tasik-kab", tasikmalayaKabRegionService);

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
