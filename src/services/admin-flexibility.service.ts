import { $requestWithToken } from "@/api/general";
import {
  AdminPermission,
  AdminSubRole,
  IAdminCategoryItem,
  IAdminInvoiceItem,
  IAdminLocationsResponse,
  IAdminOverviewData,
  IAdminPlan,
  IAllPlatformSettings,
  IAuditLogEntry,
  IWithdrawalsResponse,
} from "@/interface/admin";
import { IFetchOptions, IMeta } from "@/interface/general";
import { buildNextTags } from "@/lib/cacheTags";
import { safeServiceCall } from "@/lib/safeService";

export const fetchAdminOverview = async (
  token: string,
  options?: IFetchOptions
) => {
  return safeServiceCall(async () => {
    const nextConfig = buildNextTags(["admin-overview"], options);
    return await $requestWithToken.get<IAdminOverviewData>(
      "/admin/overview",
      token,
      options?.cache ?? "no-store",
      nextConfig
    );
  });
};

export const fetchAdminPlans = async (
  token: string,
  options?: IFetchOptions
) => {
  return safeServiceCall(async () => {
    const nextConfig = buildNextTags(["admin-plans", "plans"], options);
    return await $requestWithToken.get<{
      plans: IAdminPlan[];
      durations: number[];
    }>("/admin/plans", token, options?.cache ?? "no-store", nextConfig);
  });
};

export const fetchAdminCategories = async (
  token: string,
  params?: { type?: "property" | "product"; search?: string },
  options?: IFetchOptions
) => {
  return safeServiceCall(async () => {
    const qs = new URLSearchParams();
    if (params?.type) qs.set("type", params.type);
    if (params?.search) qs.set("search", params.search);
    const url = `/admin/categories${qs.toString() ? `?${qs.toString()}` : ""}`;
    const nextConfig = buildNextTags(["admin-categories"], options);
    return await $requestWithToken.get<IAdminCategoryItem[]>(
      url,
      token,
      options?.cache ?? "no-store",
      nextConfig
    );
  });
};

export const fetchAdminPlatformSettings = async (
  token: string,
  options?: IFetchOptions
) => {
  return safeServiceCall(async () => {
    const nextConfig = buildNextTags(["admin-platform-settings"], options);
    return await $requestWithToken.get<{
      settings: IAllPlatformSettings;
      rolesMetadata: {
        subRoles: AdminSubRole[];
        permissions: AdminPermission[];
        roleDefaults: Record<AdminSubRole, AdminPermission[]>;
      };
    }>(
      "/admin/platform-settings",
      token,
      options?.cache ?? "no-store",
      nextConfig
    );
  });
};

export const fetchAdminWithdrawals = async (
  token: string,
  params?: { page?: number; limit?: number; status?: string; search?: string },
  options?: IFetchOptions
) => {
  return safeServiceCall(async () => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.status) qs.set("status", params.status);
    if (params?.search) qs.set("search", params.search);
    const url = `/admin/withdrawals${qs.toString() ? `?${qs.toString()}` : ""}`;
    const nextConfig = buildNextTags(["admin-withdrawals"], options);
    return await $requestWithToken.get<IWithdrawalsResponse>(
      url,
      token,
      options?.cache ?? "no-store",
      nextConfig
    );
  });
};

export const fetchAdminInvoices = async (
  token: string,
  params?: { page?: number; limit?: number; status?: string },
  options?: IFetchOptions
) => {
  return safeServiceCall(async () => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.status) qs.set("status", params.status);
    const url = `/admin/invoices${qs.toString() ? `?${qs.toString()}` : ""}`;
    const nextConfig = buildNextTags(["admin-invoices"], options);
    return await $requestWithToken.get<{
      data: IAdminInvoiceItem[];
      meta?: IMeta;
    }>(url, token, options?.cache ?? "no-store", nextConfig);
  });
};

export const fetchAdminCoInvestments = async (
  token: string,
  params?: { page?: number; limit?: number; status?: string },
  options?: IFetchOptions
) => {
  return safeServiceCall(async () => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.status) qs.set("status", params.status);
    const url = `/admin/co-investments${qs.toString() ? `?${qs.toString()}` : ""}`;
    const nextConfig = buildNextTags(["admin-co-investments"], options);
    return await $requestWithToken.get<{
      data: any[];
      meta?: IMeta;
    }>(url, token, options?.cache ?? "no-store", nextConfig);
  });
};

export const fetchAdminAuditLogs = async (
  token: string,
  params?: {
    page?: number;
    limit?: number;
    action?: string;
    entityType?: string;
    search?: string;
  },
  options?: IFetchOptions
) => {
  return safeServiceCall(async () => {
    const qs = new URLSearchParams();
    if (params?.page) qs.set("page", String(params.page));
    if (params?.limit) qs.set("limit", String(params.limit));
    if (params?.action) qs.set("action", params.action);
    if (params?.entityType) qs.set("entityType", params.entityType);
    if (params?.search) qs.set("search", params.search);
    const url = `/admin/audit-logs${qs.toString() ? `?${qs.toString()}` : ""}`;
    const nextConfig = buildNextTags(["admin-audit-logs"], options);
    return await $requestWithToken.get<{
      data: IAuditLogEntry[];
      meta?: IMeta;
    }>(url, token, options?.cache ?? "no-store", nextConfig);
  });
};

export const fetchAdminLocations = async (
  token: string,
  params?: { countryId?: number; search?: string },
  options?: IFetchOptions
) => {
  return safeServiceCall(async () => {
    const qs = new URLSearchParams();
    if (params?.countryId) qs.set("countryId", String(params.countryId));
    if (params?.search) qs.set("search", params.search);
    const url = `/admin/locations${qs.toString() ? `?${qs.toString()}` : ""}`;
    const nextConfig = buildNextTags(["admin-locations"], options);
    return await $requestWithToken.get<IAdminLocationsResponse>(
      url,
      token,
      options?.cache ?? "no-store",
      nextConfig
    );
  });
};
