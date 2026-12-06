import { ICategory, ISubcategory } from "./category";
import { parseMetaObject } from "./general";
import { ICity, IState } from "./location";
import { IUser } from "./user";

export interface IProductMeta {
  rejectedReason?: string;
  unit?: string;
  minOrderQuantity?: number;
  warranty?: string;
}

export const parseProductMeta = (
  meta?: string | IProductMeta | null
): IProductMeta => parseMetaObject<IProductMeta>(meta);

export const PRODUCT_UNITS = [
  { label: "Per Piece / Unit", value: "piece" },
  { label: "Per Bag", value: "bag" },
  { label: "Per Ton", value: "ton" },
  { label: "Per Carton", value: "carton" },
  { label: "Per Set", value: "set" },
  { label: "Per Pair", value: "pair" },
  { label: "Per Pack", value: "pack" },
  { label: "Per Kilogram (kg)", value: "kg" },
  { label: "Per Liter", value: "liter" },
  { label: "Per Meter", value: "meter" },
  { label: "Per Service", value: "service" },
];

export const PRODUCT_WARRANTY_OPTIONS = [
  { label: "No Warranty", value: "none" },
  { label: "1 Month", value: "1_month" },
  { label: "3 Months", value: "3_months" },
  { label: "6 Months", value: "6_months" },
  { label: "1 Year", value: "1_year" },
  { label: "2 Years", value: "2_years" },
  { label: "Manufacturer Warranty", value: "manufacturer" },
];

export const formatProductUnit = (unit?: string | null): string => {
  if (!unit) return "piece";
  return unit;
};

export const formatProductWarranty = (warranty?: string | null): string => {
  if (!warranty || warranty === "none") return "No Warranty";
  return (
    PRODUCT_WARRANTY_OPTIONS.find((opt) => opt.value === warranty)?.label ||
    warranty
  );
};

export enum PRODUCT_CONDITION_ENUMS {
  NEW = "new",
  USED = "used",
  REFURBISHED = "refurbished",
  NOT_APPLICABLE = "not_applicable",
}

export enum IPRODUCT_STATUS_ENUMS {
  DRAFT = "draft",
  PUBLISHED = "published",
  PENDING = "pending",
  CLOSED = "closed",
  REJECTED = "rejected",
}

export type IProductStatus =
  | "draft"
  | "published"
  | "pending"
  | "closed"
  | "rejected";

export type IProductCondition =
  | "new"
  | "used"
  | "refurbished"
  | "not_applicable";

export type IProductAvailability = "available" | "sold";

export interface IProduct {
  id: string;
  title: string;
  description: string;
  price: number;
  currency?: string;
  condition: IProductCondition;
  status: IProductStatus;
  brand?: string | null;
  model?: string | null;
  specifications?: string | null;
  countryId: string;
  stateId: string;
  cityId: string;
  address?: string | null;
  userId: string;
  availability: IProductAvailability;
  categoryId: string;
  subcategoryId?: string | null;
  subCategoryId?: string | null;
  negotiable: boolean;
  quantity: number;
  views: number;
  files: IProductFileRecord[];
  defaultImageUrl?: string | null;
  meta?: string | null;
  featuredOverride?: "pinned" | "excluded" | null;
  featuredUntil?: string | null;
  isFrontPage?: boolean;
  user?: IUser;
  category?: ICategory;
  subcategory?: ISubcategory;
  state?: IState;
  city?: ICity;
  createdAt: string;
  updatedAt: string;
}

export interface IProductFileRecord {
  id: string;
  productId: string;
  fileUrl: string;
  fileName: string;
  fileType: string;
  meta: string | IProductFileMetadata;
  createdAt: string;
  updatedAt: string;
}

export interface IProductFileMetadata {
  clientName: string;
  size: number;
  type: string;
  caption?: string;
}
