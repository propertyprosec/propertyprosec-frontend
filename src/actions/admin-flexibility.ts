"use server";

import { $requestWithToken } from "@/api/general";
import { getAuthUserToken } from "./affiliates";
import { revalidatePath, revalidateTag } from "next/cache";
import { cleanServerData, formatServerError } from "@/lib/general";
import {
  AdminPermission,
  AdminSubRole,
  PlatformSettingSection,
} from "@/interface/admin";
import { IUserRole } from "@/interface/user";

function revalidateCommonAdmin() {
  revalidateTag("admin-overview");
  revalidateTag("admin-audit-logs");
}

// ---- Subscription Plans ----
export const createPlanAction = async (payload: {
  name: string;
  description?: string | null;
  price: number;
  currency?: string;
  duration: number;
  order?: number;
  discountPercentage?: number | null;
  features: string[];
  postLimit?: number | null;
  rankPriority?: number;
  frontPageEligible?: boolean;
  allowVideo?: boolean;
  isPopular?: boolean;
  isActive?: boolean;
}) => {
  try {
    const token = await getAuthUserToken();
    const res = await $requestWithToken.post("/admin/plans", token, payload);
    revalidateTag("admin-plans");
    revalidateTag("plans");
    revalidateTag("platform-config");
    revalidatePath("/admin/subscriptions");
    revalidatePath("/subscriptions");
    revalidateCommonAdmin();
    return cleanServerData(res);
  } catch (error) {
    return formatServerError(error);
  }
};

export const updatePlanAction = async (
  planId: string,
  payload: Partial<{
    name: string;
    description: string | null;
    price: number;
    currency: string;
    duration: number;
    order: number;
    discountPercentage: number | null;
    features: string[];
    postLimit: number | null;
    rankPriority: number;
    frontPageEligible: boolean;
    allowVideo: boolean;
    isPopular: boolean;
    isActive: boolean;
  }>
) => {
  try {
    const token = await getAuthUserToken();
    const res = await $requestWithToken.patch(
      `/admin/plans/${planId}`,
      token,
      payload
    );
    revalidateTag("admin-plans");
    revalidateTag("plans");
    revalidateTag("platform-config");
    revalidatePath("/admin/subscriptions");
    revalidatePath("/subscriptions");
    revalidateCommonAdmin();
    return cleanServerData(res);
  } catch (error) {
    return formatServerError(error);
  }
};

export const deletePlanAction = async (planId: string) => {
  try {
    const token = await getAuthUserToken();
    const res = await $requestWithToken.delete(`/admin/plans/${planId}`, token);
    revalidateTag("admin-plans");
    revalidateTag("plans");
    revalidatePath("/admin/subscriptions");
    revalidatePath("/subscriptions");
    revalidateCommonAdmin();
    return cleanServerData(res);
  } catch (error) {
    return formatServerError(error);
  }
};

export const grantUserSubscriptionAction = async (
  userId: string,
  payload: { planId: string; durationMonths?: number; note?: string }
) => {
  try {
    const token = await getAuthUserToken();
    const res = await $requestWithToken.post(
      `/admin/users/${userId}/subscription`,
      token,
      payload
    );
    revalidateTag("subscriptions");
    revalidateTag("admin-users");
    revalidateTag("admin-plans");
    revalidatePath("/admin/subscriptions");
    revalidatePath("/admin/users");
    revalidateCommonAdmin();
    return cleanServerData(res);
  } catch (error) {
    return formatServerError(error);
  }
};

// ---- Categories & Subcategories ----
function revalidateCategories() {
  revalidateTag("admin-categories");
  revalidateTag("categories-all");
  revalidateTag("categories-property");
  revalidateTag("categories-product");
  revalidatePath("/admin/categories");
  revalidateCommonAdmin();
}

export const createCategoryAction = async (payload: {
  name: string;
  type: "property" | "product";
  description?: string | null;
  status?: "active" | "inactive";
  sortOrder?: number;
  affiliateCommissionRate?: number | null;
  escrowPlatformFeeRate?: number | null;
  inspectionFee?: number | null;
}) => {
  try {
    const token = await getAuthUserToken();
    const res = await $requestWithToken.post(
      "/admin/categories",
      token,
      payload
    );
    revalidateCategories();
    return cleanServerData(res);
  } catch (error) {
    return formatServerError(error);
  }
};

export const updateCategoryAction = async (
  categoryId: string,
  payload: Partial<{
    name: string;
    type: "property" | "product";
    description: string | null;
    status: "active" | "inactive";
    sortOrder: number;
    affiliateCommissionRate: number | null;
    escrowPlatformFeeRate: number | null;
    inspectionFee: number | null;
  }>
) => {
  try {
    const token = await getAuthUserToken();
    const res = await $requestWithToken.patch(
      `/admin/categories/${categoryId}`,
      token,
      payload
    );
    revalidateCategories();
    return cleanServerData(res);
  } catch (error) {
    return formatServerError(error);
  }
};

export const deleteCategoryAction = async (categoryId: string) => {
  try {
    const token = await getAuthUserToken();
    const res = await $requestWithToken.delete(
      `/admin/categories/${categoryId}`,
      token
    );
    revalidateCategories();
    return cleanServerData(res);
  } catch (error) {
    return formatServerError(error);
  }
};

export const createSubcategoryAction = async (payload: {
  categoryId: string;
  name: string;
  description?: string | null;
  status?: "active" | "inactive";
  sortOrder?: number;
}) => {
  try {
    const token = await getAuthUserToken();
    const res = await $requestWithToken.post(
      `/admin/categories/${payload.categoryId}/subcategories`,
      token,
      payload
    );
    revalidateCategories();
    return cleanServerData(res);
  } catch (error) {
    return formatServerError(error);
  }
};

export const updateSubcategoryAction = async (
  subcategoryId: string,
  payload: Partial<{
    categoryId: string;
    name: string;
    description: string | null;
    status: "active" | "inactive";
    sortOrder: number;
  }>
) => {
  try {
    const token = await getAuthUserToken();
    const res = await $requestWithToken.patch(
      `/admin/subcategories/${subcategoryId}`,
      token,
      payload
    );
    revalidateCategories();
    return cleanServerData(res);
  } catch (error) {
    return formatServerError(error);
  }
};

export const deleteSubcategoryAction = async (subcategoryId: string) => {
  try {
    const token = await getAuthUserToken();
    const res = await $requestWithToken.delete(
      `/admin/subcategories/${subcategoryId}`,
      token
    );
    revalidateCategories();
    return cleanServerData(res);
  } catch (error) {
    return formatServerError(error);
  }
};

// ---- Platform Settings ----
export const updatePlatformSettingsAction = async (
  section: PlatformSettingSection,
  payload: Record<string, any>
) => {
  try {
    const token = await getAuthUserToken();
    const res = await $requestWithToken.patch(
      `/admin/platform-settings/${section}`,
      token,
      payload
    );
    revalidateTag("admin-platform-settings");
    revalidateTag("platform-config");
    revalidatePath("/admin/settings");
    revalidatePath("/admin/categories");
    revalidateCommonAdmin();
    return cleanServerData(res);
  } catch (error) {
    return formatServerError(error);
  }
};

// ---- Front-Page Merchandising & Per-Property Overrides ----
export const updatePropertyMerchandisingAction = async (
  propertyId: string,
  payload: {
    featuredOverride: "pinned" | "excluded" | null;
    featuredUntil?: string | null;
    inspectionFee?: number | null;
  }
) => {
  try {
    const token = await getAuthUserToken();
    const res = await $requestWithToken.patch(
      `/admin/properties/${propertyId}/merchandising`,
      token,
      payload
    );
    revalidateTag("admin-properties");
    revalidateTag("properties");
    revalidatePath("/admin/front-page");
    revalidatePath("/admin/properties");
    revalidatePath("/");
    revalidateCommonAdmin();
    return cleanServerData(res);
  } catch (error) {
    return formatServerError(error);
  }
};

export const updateProductMerchandisingAction = async (
  productId: string,
  payload: {
    featuredOverride: "pinned" | "excluded" | null;
    featuredUntil?: string | null;
  }
) => {
  try {
    const token = await getAuthUserToken();
    const res = await $requestWithToken.patch(
      `/admin/products/${productId}/merchandising`,
      token,
      payload
    );
    revalidateTag("admin-products");
    revalidateTag("products");
    revalidatePath("/admin/front-page");
    revalidatePath("/admin/products");
    revalidatePath("/");
    revalidateCommonAdmin();
    return cleanServerData(res);
  } catch (error) {
    return formatServerError(error);
  }
};

// ---- Affiliate Withdrawals, Invoices, Co-Investments, Admin Roles ----
export const approveWithdrawalAction = async (
  transactionId: string,
  payload: { transferReference?: string; note?: string }
) => {
  try {
    const token = await getAuthUserToken();
    const res = await $requestWithToken.patch(
      `/admin/withdrawals/${transactionId}/approve`,
      token,
      payload
    );
    revalidateTag("admin-withdrawals");
    revalidatePath("/admin/payouts");
    revalidateCommonAdmin();
    return cleanServerData(res);
  } catch (error) {
    return formatServerError(error);
  }
};

export const rejectWithdrawalAction = async (
  transactionId: string,
  payload: { note?: string }
) => {
  try {
    const token = await getAuthUserToken();
    const res = await $requestWithToken.patch(
      `/admin/withdrawals/${transactionId}/reject`,
      token,
      payload
    );
    revalidateTag("admin-withdrawals");
    revalidatePath("/admin/payouts");
    revalidateCommonAdmin();
    return cleanServerData(res);
  } catch (error) {
    return formatServerError(error);
  }
};

export const approveInvoiceAdminAction = async (invoiceId: string) => {
  try {
    const token = await getAuthUserToken();
    const res = await $requestWithToken.patch(
      `/invoices/${invoiceId}/approve`,
      token,
      {}
    );
    revalidateTag("admin-invoices");
    revalidatePath("/admin/payouts");
    revalidateCommonAdmin();
    return cleanServerData(res);
  } catch (error) {
    return formatServerError(error);
  }
};

export const updateCoInvestmentStatusAction = async (
  projectId: string,
  payload: {
    status:
      | "PENDING_REVIEW"
      | "OPEN"
      | "PAUSED"
      | "FUNDED"
      | "ACTIVE"
      | "CLOSED"
      | "CANCELLED"
      | "REJECTED";
    expectedRoiPercent?: number | null;
    holdingPeriodMonths?: number | null;
    titleVerified?: boolean;
    reviewNote?: string | null;
  }
) => {
  try {
    const token = await getAuthUserToken();
    const res = await $requestWithToken.patch(
      `/admin/co-investments/${projectId}/status`,
      token,
      payload
    );
    revalidateTag("admin-co-investments");
    revalidatePath("/admin/co-investments");
    revalidatePath("/co-invest");
    revalidatePath(`/co-invest/${projectId}`);
    revalidateCommonAdmin();
    return cleanServerData(res);
  } catch (error) {
    return formatServerError(error);
  }
};

export const updateUserAdminRoleAction = async (
  userId: string,
  payload: {
    role?: IUserRole;
    adminRole?: AdminSubRole | null;
    adminPermissions?: AdminPermission[] | null;
  }
) => {
  try {
    const token = await getAuthUserToken();
    const res = await $requestWithToken.patch(
      `/admin/users/${userId}/role`,
      token,
      payload
    );
    revalidateTag("admin-users");
    revalidatePath("/admin/users");
    revalidatePath("/admin/settings");
    revalidateCommonAdmin();
    return cleanServerData(res);
  } catch (error) {
    return formatServerError(error);
  }
};

// ---- Custom States & Cities ----
function revalidateLocations(countryId?: number | null) {
  const cId = countryId || 161;
  revalidateTag("admin-locations");
  revalidateTag("countries");
  revalidateTag(`country-${cId}`);
  revalidateTag(`country-states-${cId}`);
  revalidateTag("country-161");
  revalidateTag("country-states-161");
  revalidatePath("/admin/settings");
  revalidatePath("/properties/upload");
  revalidatePath("/products/upload");
  revalidateCommonAdmin();
}

export const createStateAction = async (payload: {
  name: string;
  countryId?: number;
  stateCode?: string | null;
  latitude?: string | null;
  longitude?: string | null;
  meta?: string | null;
}) => {
  try {
    const token = await getAuthUserToken();
    const res = await $requestWithToken.post("/admin/states", token, payload);
    revalidateLocations(payload.countryId);
    return cleanServerData(res);
  } catch (error) {
    return formatServerError(error);
  }
};

export const updateStateAction = async (
  stateId: number,
  payload: Partial<{
    name: string;
    countryId: number;
    stateCode: string | null;
    latitude: string | null;
    longitude: string | null;
    meta: string | null;
  }>
) => {
  try {
    const token = await getAuthUserToken();
    const res = await $requestWithToken.patch(
      `/admin/states/${stateId}`,
      token,
      payload
    );
    revalidateLocations(payload.countryId);
    return cleanServerData(res);
  } catch (error) {
    return formatServerError(error);
  }
};

export const deleteStateAction = async (stateId: number, countryId?: number) => {
  try {
    const token = await getAuthUserToken();
    const res = await $requestWithToken.delete(
      `/admin/states/${stateId}`,
      token
    );
    revalidateLocations(countryId);
    return cleanServerData(res);
  } catch (error) {
    return formatServerError(error);
  }
};

export const createCityAction = async (payload: {
  name: string;
  stateId: number;
  type?: string | null;
  code?: string | null;
  latitude?: string | null;
  longitude?: string | null;
  meta?: string | null;
}, countryId?: number) => {
  try {
    const token = await getAuthUserToken();
    const res = await $requestWithToken.post("/admin/cities", token, payload);
    revalidateLocations(countryId);
    return cleanServerData(res);
  } catch (error) {
    return formatServerError(error);
  }
};

export const updateCityAction = async (
  cityId: number,
  payload: Partial<{
    name: string;
    stateId: number;
    type: string | null;
    code: string | null;
    latitude: string | null;
    longitude: string | null;
    meta: string | null;
  }>,
  countryId?: number
) => {
  try {
    const token = await getAuthUserToken();
    const res = await $requestWithToken.patch(
      `/admin/cities/${cityId}`,
      token,
      payload
    );
    revalidateLocations(countryId);
    return cleanServerData(res);
  } catch (error) {
    return formatServerError(error);
  }
};

export const deleteCityAction = async (cityId: number, countryId?: number) => {
  try {
    const token = await getAuthUserToken();
    const res = await $requestWithToken.delete(`/admin/cities/${cityId}`, token);
    revalidateLocations(countryId);
    return cleanServerData(res);
  } catch (error) {
    return formatServerError(error);
  }
};
