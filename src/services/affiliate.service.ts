import { $requestWithToken } from "@/api/general";
import { IFetchOptions } from "@/interface/general";
import { buildNextTags } from "@/lib/cacheTags";
import { IProduct } from "@/interface/product";
import { IProperty } from "@/interface/property";
import { safeServiceCall } from "@/lib/safeService";

export interface IAffiliateShop {
  properties: IProperty[];
  products: IProduct[];
  totalItems: number;
}
export const fetchAffiliateShop = async (
  token: string,
  options?: IFetchOptions
) => {
  return safeServiceCall(async () => {
    const nextConfig = buildNextTags(["affiliate-shop"], options);

    const response = await $requestWithToken.get<IAffiliateShop>(
      `/affiliates/myshop`,
      token,
      options?.cache ?? "force-cache",
      nextConfig
    );
    return response;
  });
};

export const addToAffiliateShop = async (token: string, propertyId: string) => {
  const payload = {
    propertyId,
  };

  try {
    const response = await $requestWithToken.post<IAffiliateShop>(
      `/affiliates/add-to-shop`,
      token,
      payload
    );
    return response;
  } catch (error) {
    throw error;
  }
};

export const fetchAffiliateStats = async (
  token: string,
  options?: IFetchOptions
) => {
  try {
    const nextConfig = buildNextTags(["affiliate-stats"], options);

    const response = await $requestWithToken.get(
      `/affiliates/stats`,
      token,
      options?.cache ?? "no-cache",
      nextConfig
    );
    return (
      response?.data || {
        affiliateWallet: {
          id: "",
          balance: 0,
          ledgerBalance: 0,
          totalBalance: 0,
          totalSpent: 0,
          currency: "NGN",
          type: "affiliate",
        },
        noOfSales: 0,
        shopItemsCount: 0,
      }
    );
  } catch (error) {
    console.error("Failed to fetch affiliate stats:", error);
    return {
      affiliateWallet: {
        id: "",
        balance: 0,
        ledgerBalance: 0,
        totalBalance: 0,
        totalSpent: 0,
        currency: "NGN",
        type: "affiliate",
      },
      noOfSales: 0,
      shopItemsCount: 0,
    };
  }
};

export const fetchAffiliateTransactions = async (
  token: string,
  options?: IFetchOptions
) => {
  try {
    const nextConfig = buildNextTags(["affiliate-transactions"], options);

    const response = await $requestWithToken.get(
      `/transactions?limit=50`,
      token,
      options?.cache ?? "no-cache",
      nextConfig
    );
    const list = response?.data;
    if (!Array.isArray(list)) return [];
    return list.filter(
      (tx: any) =>
        tx?.transactionType === "AFFILIATE" ||
        tx?.reference?.startsWith?.("AFF-") ||
        tx?.reference?.startsWith?.("WDR-") ||
        tx?.type === "property_purchase" ||
        tx?.type === "product_purchase"
    );
  } catch (error) {
    console.error("Failed to fetch affiliate transactions:", error);
    return [];
  }
};

export interface IAffiliateSale {
  id: string;
  itemType: "property" | "product";
  itemTitle: string | null;
  price: number;
  currency: string;
  commission: number;
  status: string;
  createdAt: string;
  resolvedAt: string | null;
}

export const fetchAffiliateSales = async (
  token: string,
  options?: IFetchOptions
): Promise<IAffiliateSale[]> => {
  try {
    const nextConfig = buildNextTags(["affiliate-sales"], options);

    const response = await $requestWithToken.get(
      `/affiliates/sales?limit=20`,
      token,
      options?.cache ?? "no-cache",
      nextConfig
    );
    return Array.isArray(response?.data) ? response.data : [];
  } catch (error) {
    console.error("Failed to fetch affiliate sales:", error);
    return [];
  }
};

export const requestAffiliateWithdrawal = async (
  token: string,
  amount: number
) => {
  const response = await $requestWithToken.post(
    `/affiliates/withdraw`,
    token,
    { amount }
  );
  return response;
};

