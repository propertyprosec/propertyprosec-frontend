import { $requestWithToken } from "@/api/general";

export const fetchMyWallet = async (token: string) => {
  try {
    const response = await $requestWithToken.get(
      `/users/me/wallet`,
      token,
      "no-cache"
    );
    return (
      response?.data || {
        id: "",
        balance: 0,
        ledgerBalance: 0,
        totalBalance: 0,
        totalSpent: 0,
        currency: "NGN",
        type: "main",
      }
    );
  } catch (error) {
    console.error("Failed to fetch wallet:", error);
    return null;
  }
};

export const fetchMyPayoutTransactions = async (token: string) => {
  try {
    const response = await $requestWithToken.get(
      `/transactions?limit=50`,
      token,
      "no-cache"
    );
    const list = response?.data;
    if (!Array.isArray(list)) return [];
    return list.filter(
      (tx: any) =>
        tx?.transactionType === "ESCROW_RELEASE" ||
        tx?.reference?.startsWith?.("ESC-") ||
        tx?.reference?.startsWith?.("WDR-")
    );
  } catch (error) {
    console.error("Failed to fetch payout transactions:", error);
    return [];
  }
};
