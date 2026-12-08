export interface ICategory {
  id: string;
  name: string;
  type?: "property" | "product";
  description: string;
  status: "active" | "inactive";
  slug: string;
  sortOrder?: number;
  affiliateCommissionRate?: number | null;
  escrowPlatformFeeRate?: number | null;
  inspectionFee?: number | null;
  meta?: string;
  createdAt: string;
  updatedAt: string;
  subcategories: ISubcategory[];
}

export interface ISubcategory {
  id: string;
  name: string;
  categoryId: string;
  status?: "active" | "inactive";
  sortOrder?: number;
  description?: string | null;
  createdAt: string;
  updatedAt: string;
}
