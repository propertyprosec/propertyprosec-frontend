export const propertyTypes = [
  "House",
  "Apartment",
  "Office",
  "Land",
  "Warehouse",
  "Shop",
  "Hotel",
  "Event Center",
  "School",
  "Church",
  "Mosque",
  "Factory",
  "Farm",
  "Hostel",
  "Restaurant",
  "Bar",
  "Club",
  "Gym",
  "Salon",
  "Spa",
  "Cinema",
  "Theater",
  "Hospital",
  "Clinic",
  "Pharmacy",
  "Supermarket",
  "Mall",
  "Market",
  "Petrol Station",
];

export const propertyCategories = ["Rent", "Sale"];

export const LAND_PROPERTY_TYPES = ["Land", "Farm"] as const;

export const COMMERCIAL_PROPERTY_TYPES = [
  "Office",
  "Warehouse",
  "Shop",
  "Event Center",
  "School",
  "Church",
  "Mosque",
  "Factory",
  "Restaurant",
  "Bar",
  "Club",
  "Gym",
  "Salon",
  "Spa",
  "Cinema",
  "Theater",
  "Hospital",
  "Clinic",
  "Pharmacy",
  "Supermarket",
  "Mall",
  "Market",
  "Petrol Station",
] as const;

export const isLandPropertyType = (type?: string | null): boolean =>
  !!type &&
  LAND_PROPERTY_TYPES.some((t) => t.toLowerCase() === type.toLowerCase());

export const isCommercialPropertyType = (type?: string | null): boolean =>
  !!type &&
  COMMERCIAL_PROPERTY_TYPES.some((t) => t.toLowerCase() === type.toLowerCase());

export const PROPERTY_SIZE_UNITS = [
  { label: "Square Meters (sqm)", value: "sqm" },
  { label: "Plots", value: "plots" },
  { label: "Acres", value: "acres" },
  { label: "Hectares", value: "hectares" },
];

export const PROPERTY_TITLE_DOCUMENTS = [
  { label: "Certificate of Occupancy (C of O)", value: "C of O" },
  { label: "Governor's Consent", value: "Governor's Consent" },
  { label: "Registered Deed of Assignment", value: "Deed of Assignment" },
  { label: "Gazette", value: "Gazette" },
  { label: "Excision", value: "Excision" },
  { label: "Registered Survey Plan", value: "Registered Survey" },
  { label: "Receipt & Survey", value: "Receipt & Survey" },
  { label: "Other / Unregistered", value: "Other" },
];

export const PROPERTY_FURNISHING_OPTIONS = [
  { label: "Furnished", value: "furnished" },
  { label: "Semi-Furnished", value: "semi_furnished" },
  { label: "Unfurnished", value: "unfurnished" },
];

export const PROPERTY_CONDITION_OPTIONS = [
  { label: "Newly Built", value: "newly_built" },
  { label: "Renovated", value: "renovated" },
  { label: "Used / Pre-owned", value: "used" },
  { label: "Off-Plan / Under Construction", value: "off_plan" },
];

export const PROPERTY_PRICE_PERIODS = [
  { label: "Outright / Total Price", value: "outright" },
  { label: "Per Year (/year)", value: "/year" },
  { label: "Per Month (/month)", value: "/month" },
  { label: "Per Day (/day)", value: "/day" },
  { label: "Per Plot (/plot)", value: "/plot" },
  { label: "Per Sqm (/sqm)", value: "/sqm" },
];

export const PROPERTY_AMENITIES = [
  "24/7 Power / Inverter",
  "Gated Estate / Security",
  "Parking Space",
  "Borehole / Treated Water",
  "Boys Quarters (BQ)",
  "En-suite Bedrooms",
  "Fitted Kitchen",
  "Air Conditioning",
  "Swimming Pool",
  "Gym",
  "Wi-Fi / Fiber Internet",
  "CCTV Surveillance",
  "POP Ceiling",
  "Balcony / Terrace",
  "Prepaid Meter",
];

export const LAND_AMENITIES = [
  "Fenced & Gated",
  "Dry / Solid Ground",
  "Tarred / Accessible Road",
  "Electricity Nearby",
  "Gated Estate",
  "Drainage System",
  "Corner Piece",
  "Commercial Zoning",
];

export const formatPropertyPricePeriod = (
  append?: string | null,
  categoryName?: string | null,
  short = false
): string => {
  if (append) {
    if (append === "outright") return "";
    if (short && append === "/year") return "/yr";
    if (short && append === "/month") return "/mo";
    return append;
  }
  const normalized = categoryName?.toLowerCase();
  if (normalized === "sale") return "";
  if (normalized === "shortlet") return "/day";
  if (normalized === "rent") return short ? "/yr" : "/year";
  return short ? "/yr" : "/year";
};

export const formatPropertyOptionLabel = (
  value: string | undefined | null,
  options: { label: string; value: string }[]
): string => {
  if (!value) return "";
  return options.find((opt) => opt.value === value)?.label || value;
};
