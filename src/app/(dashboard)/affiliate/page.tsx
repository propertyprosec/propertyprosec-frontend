"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { useUser } from "@/hooks/useUser";
import Commission from "@/components/affiliate/Commission";
import AffiliateWallet from "@/components/affiliate/AffiliateWallet";
import AffiliateTransactionHistory from "@/components/affiliate/AffiliateTransactionHistory";
import AffiliateSales from "@/components/affiliate/AffiliateSales";
import {
  fetchAffiliateSales,
  fetchAffiliateStats,
  fetchAffiliateTransactions,
} from "@/services/affiliate.service";
import { useRouter } from "next/navigation";
import { toast } from "@/components/ui/use-toast";
import { MY_LISTING_ROUTE, PRODUCTS_ROUTE, PROPERTIES_ROUTE } from "@/constants/routes";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCopyToClipboard } from "usehooks-ts";
import { Badge } from "@/components/ui/badge";
import { Copy, ExternalLink, Search, Store } from "lucide-react";

const AffiliateDashboardPage = () => {
  const { token, user } = useUser();
  const router = useRouter();
  const [, copyToClipboard] = useCopyToClipboard();

  const handleCopyAffiliateLink = (shopOnly: boolean) => {
    const baseUrl = window.location.origin;
    const affiliateUrl = shopOnly
      ? `${baseUrl}${PROPERTIES_ROUTE}?aff=${user?.id}&shop=true`
      : `${baseUrl}${PROPERTIES_ROUTE}?aff=${user?.id}`;

    copyToClipboard(affiliateUrl)
      .then(() => {
        toast({
          title: shopOnly ? "Shop Link Copied!" : "Referral Link Copied!",
          description: shopOnly
            ? "Your curated shop link has been copied to your clipboard."
            : "Your marketplace referral link has been copied to your clipboard.",
          variant: "success",
          duration: 3000,
        });
      })
      .catch(() => {
        toast({
          title: "Copy Failed",
          description: "Failed to copy link to clipboard",
          variant: "destructive",
          duration: 3000,
        });
      });
  };

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["affiliate-stats"],
    queryFn: () => fetchAffiliateStats(token, { cache: "no-cache" }),
    enabled: !!token,
  });

  const { data: transactions, isLoading: transactionsLoading } = useQuery({
    queryKey: ["affiliate-transactions"],
    queryFn: () => fetchAffiliateTransactions(token, { cache: "no-cache" }),
    enabled: !!token,
  });

  const { data: sales } = useQuery({
    queryKey: ["affiliate-sales"],
    queryFn: () => fetchAffiliateSales(token, { cache: "no-cache" }),
    enabled: !!token,
  });

  if (statsLoading || transactionsLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Affiliate Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track your referrals, curated shop listings, commissions, and payouts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleCopyAffiliateLink(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-primary/90 transition-colors"
          >
            <Store className="h-4 w-4" />
            <span>Copy My Shop Link</span>
          </button>
          <button
            type="button"
            onClick={() => handleCopyAffiliateLink(false)}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Copy className="h-4 w-4 text-slate-500" />
            <span>Copy Referral Link</span>
          </button>
        </div>
      </div>

      {/* Commission Summary Cards */}
      <Commission stats={stats as any} />

      {/* Wallet Overview & Payout Request */}
      {(stats as any)?.affiliateWallet && (
        <AffiliateWallet
          wallet={(stats as any).affiliateWallet}
          pendingCommission={Number((stats as any)?.pendingCommission || 0)}
        />
      )}

      <AffiliateSales sales={sales} />

      {/* Recent Transactions */}
      <AffiliateTransactionHistory
        transactions={transactions as any[]}
        isLoading={transactionsLoading}
      />

      {/* Commission Rates & Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="border-slate-200/80 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base font-semibold text-slate-900">
              Commission Structure
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100">
              <div>
                <p className="font-medium text-slate-900">Properties</p>
                <p className="text-xs text-slate-500">
                  Paid out of Prosec&apos;s 10% platform fee when escrow releases
                </p>
              </div>
              <Badge variant="secondary" className="font-semibold">
                2.5% Commission
              </Badge>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100">
              <div>
                <p className="font-medium text-slate-900">
                  Marketplace Products
                </p>
                <p className="text-xs text-slate-500">
                  Paid out of Prosec&apos;s 10% platform fee on referred product orders
                </p>
              </div>
              <Badge variant="secondary" className="font-semibold">
                2.5% Commission
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base font-semibold text-slate-900">
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            <button
              type="button"
              onClick={() => router.push(MY_LISTING_ROUTE)}
              className="w-full flex items-center justify-between p-3 border border-slate-200/80 rounded-xl hover:bg-slate-50 transition-colors text-left"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
                  <Store className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Manage My Shop
                  </p>
                  <p className="text-xs text-slate-500">
                    View and curate properties in your affiliate shop
                  </p>
                </div>
              </div>
              <ExternalLink className="h-4 w-4 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => router.push(PROPERTIES_ROUTE)}
              className="w-full flex items-center justify-between p-3 border border-slate-200/80 rounded-xl hover:bg-slate-50 transition-colors text-left"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-sky-50 text-primary">
                  <Search className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Browse Marketplace Properties
                  </p>
                  <p className="text-xs text-slate-500">
                    Discover listings to add to your shop or share directly
                  </p>
                </div>
              </div>
              <ExternalLink className="h-4 w-4 text-slate-400" />
            </button>

            <button
              type="button"
              onClick={() => router.push(PRODUCTS_ROUTE)}
              className="w-full flex items-center justify-between p-3 border border-slate-200/80 rounded-xl hover:bg-slate-50 transition-colors text-left"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
                  <Search className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    Browse Marketplace Products
                  </p>
                  <p className="text-xs text-slate-500">
                    Add home essentials and construction products to your shop
                  </p>
                </div>
              </div>
              <ExternalLink className="h-4 w-4 text-slate-400" />
            </button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AffiliateDashboardPage;
