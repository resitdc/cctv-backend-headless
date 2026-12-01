import { RegionInfo } from "@dataTypes/cctv.types";
import { NotFoundError } from "@utils/errors";
import { IRegionProvider } from "./base/RegionProvider.interface";
import bandungRegionService from "./bandung";
import jakartaRegionService from "./jakarta";

const providers: IRegionProvider[] = [
  bandungRegionService,
  jakartaRegionService,
];

const providerMap = new Map<string, IRegionProvider>(
  providers.map((provider) => [provider.regionCode.toLowerCase(), provider])
);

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
