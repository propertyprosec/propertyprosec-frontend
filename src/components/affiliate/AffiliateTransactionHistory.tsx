import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/payment";
import { Activity, ArrowUpRight, ArrowDownLeft } from "lucide-react";
import { DateTime } from "luxon";

interface Transaction {
  id: string;
  amount: string | number;
  type: string;
  status: string;
  narration: string;
  date: string;
  createdAt?: string;
  currency: string;
  reference: string;
}

interface AffiliateTransactionHistoryProps {
  transactions?: Transaction[];
  isLoading?: boolean;
}

const AffiliateTransactionHistory = ({
  transactions,
  isLoading,
}: AffiliateTransactionHistoryProps) => {
  const safeTransactions = Array.isArray(transactions) ? transactions : [];

  if (isLoading) {
    return (
      <Card className="border-slate-200/80 shadow-xs">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base font-semibold">
            <Activity className="h-4 w-4 text-slate-600" />
            Commission & Payout History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-slate-200/80 shadow-xs">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <Activity className="h-4 w-4 text-slate-600" />
          Commission & Payout History
        </CardTitle>
      </CardHeader>
      <CardContent>
        {safeTransactions.length > 0 ? (
          <div className="space-y-3">
            {safeTransactions.map((transaction) => {
              const isWithdrawal =
                transaction.reference?.startsWith("WDR-") ||
                transaction.narration?.toLowerCase().includes("withdrawal");
              const dateIso = transaction.date || transaction.createdAt || "";
              const formattedDate = dateIso
                ? DateTime.fromISO(dateIso).toFormat("dd LLL yyyy, hh:mm a")
                : "—";

              return (
                <div
                  key={transaction.id}
                  className="flex items-center justify-between p-4 border border-slate-200/80 rounded-xl hover:bg-slate-50/70 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`p-2.5 rounded-xl shrink-0 ${
                        isWithdrawal
                          ? "bg-amber-50 text-amber-600"
                          : "bg-emerald-50 text-emerald-600"
                      }`}
                    >
                      {isWithdrawal ? (
                        <ArrowDownLeft className="h-4 w-4" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-slate-900 truncate">
                        {transaction.narration || "Affiliate Transaction"}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <p className="text-xs text-slate-500">{formattedDate}</p>
                        <span className="text-xs text-slate-300">•</span>
                        <span className="text-xs font-mono text-slate-400">
                          {transaction.reference}
                        </span>
                        <Badge
                          variant={
                            transaction.status === "SUCCESS"
                              ? "default"
                              : "secondary"
                          }
                          className="text-[11px]"
                        >
                          {transaction.status}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0 pl-4">
                    <p
                      className={`font-bold text-base ${
                        isWithdrawal ? "text-amber-600" : "text-emerald-600"
                      }`}
                    >
                      {isWithdrawal ? "-" : "+"}
                      {formatPrice(
                        transaction.amount,
                        transaction.currency || "NGN"
                      )}
                    </p>
                    <p className="text-xs text-slate-400">
                      {transaction.currency || "NGN"}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-10">
            <Activity className="h-12 w-12 mx-auto mb-3 text-slate-300" />
            <h3 className="text-base font-semibold text-slate-900 mb-1">
              No commission activity yet
            </h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mb-4">
              Add properties to your shop and share your affiliate referral link
              to earn commissions on completed property transactions.
            </p>
            <div className="inline-flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-slate-600 bg-slate-50 px-4 py-2 rounded-lg border border-slate-200/70">
              <span>• Sale properties: 2% commission</span>
              <span>• Rent & Shortlet properties: 5% commission</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AffiliateTransactionHistory;
