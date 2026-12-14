"use client";

import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/payment";
import {
  Wallet,
  TrendingUp,
  DollarSign,
  CreditCard,
  ArrowUpRight,
  Building2,
} from "lucide-react";
import CustomButton from "../buttons/CustomButton";
import { useUser } from "@/hooks/useUser";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { requestAffiliateWithdrawal } from "@/services/affiliate.service";
import { toast } from "../ui/use-toast";
import Link from "next/link";
import { PROFILE_ROUTE } from "@/constants/routes";
import { Input } from "@/components/ui/input";
import PriceInput from "@/components/inputs/PriceInput";

interface AffiliateWalletProps {
  pendingCommission?: number;
  pendingLabel?: string;
  queryKeys?: string[];
  wallet: {
    id: string;
    balance: string | number;
    ledgerBalance: string | number;
    totalBalance: string | number;
    totalSpent: string | number;
    meta?: null;
    currency: string;
    type: string;
    userId?: string;
    createdAt?: string;
    updatedAt?: string;
  };
}

const AffiliateWallet = ({
  wallet,
  pendingCommission = 0,
  pendingLabel = "Pending Commission",
  queryKeys = ["affiliate-stats", "affiliate-transactions"],
}: AffiliateWalletProps) => {
  const { user, token } = useUser();
  const queryClient = useQueryClient();
  const [showWithdrawForm, setShowWithdrawForm] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("");

  const availableBalance = Number(wallet?.balance || 0);
  const bankAccountNumber =
    (user as any)?.bankAccountNumber || (user as any)?.accountNumber;
  const bankAccountName =
    (user as any)?.bankAccountName ||
    (user as any)?.accountName ||
    user?.fullName;
  const hasBankDetails = Boolean(bankAccountNumber && user?.bankName);

  const withdrawMutation = useMutation({
    mutationFn: async (amount: number) => {
      return await requestAffiliateWithdrawal(token, amount);
    },
    onSuccess: (res: any) => {
      setShowWithdrawForm(false);
      setWithdrawAmount("");
      queryKeys.forEach((key) =>
        queryClient.invalidateQueries({ queryKey: [key] })
      );
      toast({
        title: "Payout Requested",
        description:
          res?.message || "Your withdrawal request has been submitted.",
        variant: "success",
        duration: 4000,
      });
    },
    onError: (err: any) => {
      toast({
        title: "Withdrawal Failed",
        description:
          err?.response?.data?.message ||
          err?.message ||
          "Could not process withdrawal request.",
        variant: "destructive",
        duration: 4000,
      });
    },
  });

  const handleWithdrawSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(withdrawAmount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid withdrawal amount.",
        variant: "destructive",
      });
      return;
    }
    if (numericAmount > availableBalance) {
      toast({
        title: "Insufficient Balance",
        description: "Withdrawal amount exceeds your available wallet balance.",
        variant: "destructive",
      });
      return;
    }
    withdrawMutation.mutate(numericAmount);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Wallet className="h-5 w-5 text-slate-700" />
          <h2 className="text-lg font-semibold text-slate-900">
            Wallet & Payouts
          </h2>
        </div>

        <CustomButton
          variant={showWithdrawForm ? "secondary" : "primary"}
          className="w-auto px-4 py-2 text-sm flex items-center gap-1.5"
          onClick={() => setShowWithdrawForm((prev) => !prev)}
          disabled={availableBalance <= 0}
        >
          <ArrowUpRight className="h-4 w-4" />
          <span>{showWithdrawForm ? "Cancel Payout" : "Request Payout"}</span>
        </CustomButton>
      </div>

      {showWithdrawForm && (
        <Card className="border-primary/30 bg-sky-50/40">
          <CardContent className="pt-5">
            {!hasBankDetails ? (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="text-sm text-slate-700">
                  <p className="font-semibold text-slate-900">
                    Bank Account Required
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Please add your bank name and account number in your profile
                    before requesting a payout.
                  </p>
                </div>
                <Link
                  href={PROFILE_ROUTE}
                  className="inline-flex items-center rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary/90"
                >
                  Update Bank Details →
                </Link>
              </div>
            ) : (
              <form
                onSubmit={handleWithdrawSubmit}
                className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
              >
                <div className="flex-1 space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Withdrawal Amount ({wallet?.currency || "NGN"})
                  </label>
                  <div className="flex items-center gap-2">
                    <PriceInput
                      value={withdrawAmount}
                      onValueChange={setWithdrawAmount}
                      placeholder={`Max: ${formatPrice(availableBalance)}`}
                      className="h-10 w-full max-w-xs rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-primary focus:outline-none sm:h-10"
                    />
                    <button
                      type="button"
                      onClick={() => setWithdrawAmount(String(availableBalance))}
                      className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-primary hover:bg-slate-50"
                    >
                      Max
                    </button>
                  </div>
                  <p className="text-xs text-slate-500 flex items-center gap-1.5 pt-1">
                    <Building2 className="h-3.5 w-3.5 text-slate-400" />
                    <span>
                      Payout destination: <strong>{user?.bankName}</strong> •{" "}
                      {bankAccountNumber} ({bankAccountName})
                    </span>
                  </p>
                </div>

                <CustomButton
                  type="submit"
                  className="w-auto px-5 py-2.5 text-sm"
                  loading={withdrawMutation.isPending}
                  disabled={withdrawMutation.isPending}
                >
                  Submit Payout Request
                </CustomButton>
              </form>
            )}
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-slate-200/80 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Available Balance
            </CardTitle>
            <DollarSign className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">
              {formatPrice(wallet?.balance || 0)}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">Ready to withdraw</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              {pendingLabel}
            </CardTitle>
            <CreditCard className="h-4 w-4 text-slate-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">
              {formatPrice(pendingCommission)}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">In escrow, not yet released</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Earnings
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">
              {formatPrice(wallet?.totalBalance || 0)}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">All-time earnings</p>
          </CardContent>
        </Card>

        <Card className="border-slate-200/80 shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Withdrawn
            </CardTitle>
            <Wallet className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-amber-600">
              {formatPrice(wallet?.totalSpent || 0)}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">Amount withdrawn</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AffiliateWallet;
