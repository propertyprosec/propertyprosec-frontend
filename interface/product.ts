import { ICategory, ISubcategory } from "./category";
import { ICity, IState } from "./location";
import { IUser } from "./user";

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
}
