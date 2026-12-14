"use client";

import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useUser } from "@/hooks/useUser";
import AffiliateWallet from "@/components/affiliate/AffiliateWallet";
import AffiliateTransactionHistory from "@/components/affiliate/AffiliateTransactionHistory";
import { fetchMyPayoutTransactions, fetchMyWallet } from "@/services/wallet.service";
import { fetchOrders } from "@/services/order.service";
import { IOrder } from "@/interface/order";

const PENDING_STATUSES = ["IN_ESCROW", "DELIVERED", "DISPUTED", "WITHHELD"];

const WalletPage = () => {
  const { token } = useUser();

  const { data: wallet, isLoading } = useQuery({
    queryKey: ["vendor-wallet"],
    queryFn: () => fetchMyWallet(token),
    enabled: !!token,
  });

  const { data: transactions, isLoading: transactionsLoading } = useQuery({
    queryKey: ["vendor-wallet-transactions"],
    queryFn: () => fetchMyPayoutTransactions(token),
    enabled: !!token,
  });

  const { data: orders } = useQuery({
    queryKey: ["vendor-wallet-orders"],
    queryFn: () => fetchOrders(token, { role: "vendor", limit: 100 }),
    enabled: !!token,
  });

  const pendingPayout = useMemo(() => {
    const list: IOrder[] = orders?.data?.data || [];
    return list
      .filter((o) => PENDING_STATUSES.includes(o.status))
      .reduce((sum, o) => sum + Number(o.vendorAmount || 0), 0);
  }, [orders]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Wallet</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Proceeds from released escrow orders and your payout requests
        </p>
      </div>

      {wallet && (
        <AffiliateWallet
          wallet={wallet as any}
          pendingCommission={pendingPayout}
          pendingLabel="Pending Payout"
          queryKeys={["vendor-wallet", "vendor-wallet-transactions"]}
        />
      )}

      <AffiliateTransactionHistory
        transactions={transactions as any[]}
        isLoading={transactionsLoading}
        title="Sales Payout History"
      />
    </div>
  );
};

export default WalletPage;
