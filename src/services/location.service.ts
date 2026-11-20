import { $requestWithoutToken } from "@/api/general";
import { ICountry } from "@/interface/location";
import { safeServiceCall } from "@/lib/safeService";

export const fetchCountries = async () => {
  return safeServiceCall(async () => {
    const response = await $requestWithoutToken.get<ICountry[]>(
      "/countries",
      "force-cache",
      { revalidate: 3600, tags: ["countries"] }
    );
    return response;
  });
};

export const fetchStates = async (countryId: string) => {
  return safeServiceCall(async () => {
    const response = await $requestWithoutToken.get<ICountry[]>(
      `/countries/${countryId}/states`,
      "force-cache",
      { revalidate: 3600, tags: [`country-states-${countryId}`] }
    );
    return response;
  });
};

export const fetchACountry = async (countryId: string) => {
  return safeServiceCall(async () => {
    const response = await $requestWithoutToken.get<ICountry>(
      `/countries/${countryId}`,
      "force-cache",
      { revalidate: 3600, tags: [`country-${countryId}`] }
    );
    return response;
  });
};

