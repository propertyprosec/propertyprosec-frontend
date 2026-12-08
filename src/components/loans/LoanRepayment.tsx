"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CreditCard, Loader2, CheckCircle2 } from "lucide-react";
import { formatPrice } from "@/lib/payment";
import { useToast } from "@/components/ui/use-toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useUser } from "@/hooks/useUser";
import { getLoanById, getLoanRepaymentDetails } from "@/services/loan.service";
import { getPaymentCallbackUrl } from "@/constants/env";
import { useRouter } from "next/navigation";
import { initializeTransactionApi } from "@/services/payment.service";
import { formatDate } from "@/lib/date";

interface LoanRepaymentData {
  amount: number;
  callbackUrl: string;
  loanId: string;
  repaymentAmount: number;
  repaymentType: "FULL" | "PARTIAL";
}

interface LoanRepaymentProps {
  loanId: string;
  loanStatus: string;
}

export default function LoanRepayment({
  loanId,
  loanStatus,
}: LoanRepaymentProps) {
  const { toast } = useToast();
  const { token } = useUser();
  const router = useRouter();
  const [customAmount, setCustomAmount] = useState<string>("");

  const repaymentQuery = useQuery({
    queryKey: ["loan-repayment-details", loanId, token],
    queryFn: () => getLoanRepaymentDetails(loanId, token),
    enabled:
      !!loanId &&
      !!token &&
      (loanStatus === "disbursed" ||
        loanStatus === "overdue" ||
        loanStatus === "completed"),
  });

  const loan = useQuery({
    queryKey: ["loan-details", loanId, token],
    queryFn: () => getLoanById(loanId, token),
    enabled: !!loanId && !!token,
  });

  const mutation = useMutation({
    mutationFn: async (data: LoanRepaymentData) => {
      return await initializeTransactionApi(token, {
        type: "loan_repayment",
        amount: data.amount,
        callbackUrl: data.callbackUrl,
        metadata: {
          loanId: data.loanId,
          repaymentAmount: data.repaymentAmount,
          repaymentType: data.repaymentType,
        },
      });
    },
    onSuccess: (data) => {
      router.replace(data?.data?.authorization_url || "");
    },
    onError: (error) => {
      console.error(error);
      toast({
        title: "Error",
        description: "Failed to initialize loan repayment",
        variant: "destructive",
      });
    },
  });

  const details = repaymentQuery.data?.data?.repaymentDetails;
  const repaymentHistory = repaymentQuery.data?.data?.repaymentHistory || [];

  const fallbackPrincipal = parseFloat(loan.data?.data?.loanAmount || "0") || 0;
  const fallbackInterestRate = loan.data?.data?.interestRate || 10;
  const fallbackTotal =
    fallbackPrincipal + (fallbackPrincipal * fallbackInterestRate) / 100;

  const totalDue = details?.totalAmountDue ?? fallbackTotal;
  const totalPaid = details?.totalPaid ?? 0;
  const penaltyAmount = details?.penaltyAmount ?? 0;
  const totalOutstanding =
    loanStatus === "completed"
      ? 0
      : details?.totalOutstanding ?? Math.max(0, totalDue - totalPaid);
  const monthlyPayment = details?.monthlyPayment ?? totalOutstanding;

  const onRepay = (type: "FULL" | "PARTIAL", overrideAmount?: number) => {
    const amountToPay =
      overrideAmount !== undefined
        ? Math.min(overrideAmount, totalOutstanding)
        : type === "PARTIAL"
        ? Math.min(monthlyPayment, totalOutstanding)
        : totalOutstanding;

    if (!amountToPay || amountToPay <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid repayment amount greater than zero.",
        variant: "destructive",
      });
      return;
    }

    mutation.mutate({
      amount: Math.ceil(amountToPay),
      callbackUrl: getPaymentCallbackUrl("loan_repayment"),
      loanId,
      repaymentAmount: Math.ceil(amountToPay),
      repaymentType:
        Math.ceil(amountToPay) >= Math.ceil(totalOutstanding)
          ? "FULL"
          : "PARTIAL",
    });
  };

  const handleCustomRepay = () => {
    const parsed = parseFloat(customAmount.replace(/,/g, ""));
    if (isNaN(parsed) || parsed <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid amount to repay.",
        variant: "destructive",
      });
      return;
    }
    if (parsed > Math.ceil(totalOutstanding)) {
      toast({
        title: "Amount Exceeds Balance",
        description: `Amount cannot exceed your outstanding balance of ${formatPrice(
          totalOutstanding
        )}.`,
        variant: "destructive",
      });
      return;
    }
    onRepay(parsed >= totalOutstanding ? "FULL" : "PARTIAL", parsed);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-primary" />
              Loan Repayment
            </span>
            {loanStatus === "completed" && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Fully Repaid
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-5">
            {loan.data?.data && (
              <div className="space-y-2.5 bg-gray-50/80 p-4 rounded-xl border border-gray-200/80">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-600">
                    Principal Amount
                  </span>
                  <span className="text-sm font-semibold text-gray-900">
                    {formatPrice(parseFloat(loan.data.data.loanAmount))}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-600">
                    Interest ({loan.data.data.interestRate}%)
                  </span>
                  <span className="text-sm font-semibold text-gray-900">
                    {formatPrice(
                      (parseFloat(loan.data.data.loanAmount) *
                        (loan.data.data.interestRate || 10)) /
                        100
                    )}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-600">
                    Total Payable
                  </span>
                  <span className="text-sm font-semibold text-gray-900">
                    {formatPrice(totalDue)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-600">
                    Amount Paid So Far
                  </span>
                  <span className="text-sm font-semibold text-primary">
                    {formatPrice(totalPaid)}
                  </span>
                </div>
                {penaltyAmount > 0 && (
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-red-600">
                      Overdue Penalty
                    </span>
                    <span className="text-sm font-semibold text-red-600">
                      {formatPrice(penaltyAmount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-center pt-3 border-t border-gray-200">
                  <span className="text-base font-bold text-gray-900">
                    Outstanding Balance
                  </span>
                  <span className="text-lg font-bold text-emerald-600">
                    {formatPrice(totalOutstanding)}
                  </span>
                </div>
              </div>
            )}

            {totalOutstanding > 0 &&
              (loanStatus === "disbursed" || loanStatus === "overdue") && (
                <div className="space-y-4 pt-1">
                  <div className="flex flex-col sm:flex-row gap-3">
                    {monthlyPayment > 0 &&
                      monthlyPayment < totalOutstanding && (
                        <Button
                          variant="outline"
                          onClick={() => onRepay("PARTIAL")}
                          disabled={!loan.data?.data || mutation.isPending}
                          className="w-full"
                        >
                          Pay Installment ({formatPrice(monthlyPayment)})
                        </Button>
                      )}
                    <Button
                      onClick={() => onRepay("FULL")}
                      disabled={!loan.data?.data || mutation.isPending}
                      className="w-full"
                    >
                      {mutation.isPending ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                          Processing Payment...
                        </>
                      ) : (
                        <>
                          <CreditCard className="h-4 w-4 mr-2" />
                          Pay Full Balance ({formatPrice(totalOutstanding)})
                        </>
                      )}
                    </Button>
                  </div>

                  {/* Custom partial payment option */}
                  <div className="pt-3 border-t border-gray-100">
                    <label className="block text-xs font-medium text-gray-600 mb-2">
                      Or pay a custom amount (up to{" "}
                      {formatPrice(totalOutstanding)})
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <Input
                        type="number"
                        min={100}
                        max={Math.ceil(totalOutstanding)}
                        placeholder="Enter amount in NGN..."
                        value={customAmount}
                        onChange={(e) => setCustomAmount(e.target.value)}
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={handleCustomRepay}
                        disabled={
                          !customAmount ||
                          !loan.data?.data ||
                          mutation.isPending
                        }
                        className="shrink-0"
                      >
                        Pay Custom Amount
                      </Button>
                    </div>
                  </div>
                </div>
              )}

            {repaymentHistory.length > 0 && (
              <div className="pt-4 border-t border-gray-200">
                <h4 className="text-sm font-semibold text-gray-900 mb-3">
                  Repayment History ({repaymentHistory.length})
                </h4>
                <div className="space-y-2">
                  {repaymentHistory.map((item) => (
                    <div
                      key={item.id}
                      className="flex justify-between items-center text-sm bg-gray-50 p-3 rounded-xl border border-gray-200/80"
                    >
                      <div>
                        <p className="font-semibold text-gray-900">
                          {formatPrice(item.amount)}{" "}
                          <span className="text-xs font-normal text-gray-500">
                            ({item.type})
                          </span>
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          Ref: {item.paymentReference} •{" "}
                          {formatDate(item.repaymentDate || item.createdAt)}
                        </p>
                      </div>
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {item.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
