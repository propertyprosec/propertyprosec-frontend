import type { ICountry } from "@/interface/location";

const PRIORITY_COUNTRIES = ["nigeria", "ghana"];

/**
 * Sort countries with Nigeria and Ghana pinned to the top, followed by the rest alphabetically.
 */
export function sortCountriesWithPriority(countries: ICountry[]): ICountry[] {
  return countries.slice().sort((a, b) => {
    const aIdx = PRIORITY_COUNTRIES.indexOf(a.name.trim().toLowerCase());
    const bIdx = PRIORITY_COUNTRIES.indexOf(b.name.trim().toLowerCase());
    if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
    if (aIdx !== -1) return -1;
    if (bIdx !== -1) return 1;
    return a.name.localeCompare(b.name);
  });
}
