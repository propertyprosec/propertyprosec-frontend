"use client";

import React, { useEffect, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { CheckCircle2, Loader2, RefreshCw, XCircle } from "lucide-react";
import { useUser } from "@/hooks/useUser";
import { useToast } from "@/components/ui/use-toast";
import { useMutation } from "@tanstack/react-query";
import { verifyTransactionApi } from "@/services/payment.service";
import { extractServerErrorMessage } from "@/lib/general";
import CustomButton from "@/components/buttons/CustomButton";
import Link from "next/link";
import {
  CO_INVEST_ROUTE,
  DASHBOARD_LOAN_ROUTE,
  DASHBOARD_ROUTE,
  MY_INSPECTIONS_ROUTE,
  MY_PURCHASES_ROUTE,
  PROPERTIES_ROUTE,
  SIGN_IN_ROUTE,
  SUBSCRIPTION_ROUTE,
} from "@/constants/routes";

export default function VerifyTransactionPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();
  const { token, status } = useUser();
  const hasAttemptedRef = useRef(false);

  const reference =
    searchParams.get("reference") || searchParams.get("trxref") || "";

  const verifyMutation = useMutation({
    mutationFn: verifyTransactionApi,
    onSuccess: (response) => {
      console.log("Verification response:", response);

      const rawMeta = response?.data?.metadata;
      const parsedMeta =
        typeof rawMeta === "string"
          ? (() => {
              try {
                return JSON.parse(rawMeta);
              } catch {
                return undefined;
              }
            })()
          : rawMeta;

      const rawType =
        response?.data?.type ||
        parsedMeta?.type ||
        (response?.data as any)?.transactionData?.transaction?.type ||
        (response?.data as any)?.transactionType ||
        searchParams.get("type") ||
        "";
      const transactionType = String(rawType).toLowerCase();

      toast({
        title: "Payment Confirmed",
        description: "Your transaction has been verified successfully!",
        variant: "success",
      });

      setTimeout(() => {
        switch (transactionType) {
          case "subscription":
            router.push(SUBSCRIPTION_ROUTE);
            break;
          case "inspection":
          case "property_inspection":
            router.push(MY_INSPECTIONS_ROUTE);
            break;
          case "property_purchase":
          case "product_purchase":
            router.push(MY_PURCHASES_ROUTE);
            break;
          case "co_investment":
            router.push(CO_INVEST_ROUTE);
            break;
          case "loan_repayment":
            router.push(DASHBOARD_LOAN_ROUTE);
            break;
          default:
            router.push(PROPERTIES_ROUTE);
        }
      }, 1000);
    },
    onError: (error) => {
      console.error("Verification error:", error);
      const message = extractServerErrorMessage(error);
      toast({
        title: "Verification Failed",
        description: message || "Failed to verify transaction. Please contact support.",
        variant: "destructive",
      });
    },
  });

  const handleRetry = () => {
    if (!reference || !token) return;
    verifyMutation.mutate({
      token,
      transactionId: reference,
      paymentReference: reference,
    });
  };

  useEffect(() => {
    if (hasAttemptedRef.current || status === "loading") return;

    if (!reference) {
      toast({
        title: "Missing Reference",
        description: "No payment reference found in callback URL.",
        variant: "destructive",
      });
      hasAttemptedRef.current = true;
      return;
    }

    if (!token && status === "unauthenticated") {
      hasAttemptedRef.current = true;
      return;
    }

    if (token) {
      hasAttemptedRef.current = true;
      verifyMutation.mutate({
        token,
        transactionId: reference,
        paymentReference: reference,
      });
    }
  }, [searchParams, router, token, verifyMutation, status, reference, toast]);

  if (status === "unauthenticated" && !token) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <XCircle className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">
            Authentication Required
          </h2>
          <p className="text-sm text-gray-600 mb-6">
            Please sign in to verify your payment and link it to your account.
          </p>
          <CustomButton
            as="link"
            href={`${SIGN_IN_ROUTE}?callbackUrl=${encodeURIComponent(
              typeof window !== "undefined" ? window.location.href : "/verify"
            )}`}
            className="w-full"
          >
            Sign In to Verify
          </CustomButton>
        </div>
      </div>
    );
  }

  if (verifyMutation.isSuccess) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-emerald-100 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">
            Payment Verified!
          </h2>
          <p className="text-sm text-gray-600 mb-6">
            Your transaction has been confirmed. Redirecting you to your account...
          </p>
          <div className="h-1.5 w-full bg-emerald-100 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-500 animate-pulse w-full rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  if (verifyMutation.isError || (!reference && hasAttemptedRef.current)) {
    const errorMsg =
      extractServerErrorMessage(verifyMutation.error) ||
      "We could not confirm this transaction with the payment gateway. If your card was charged, please contact support with the reference below.";

    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <XCircle className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">
            Verification Issue
          </h2>
          <p className="text-sm text-gray-600 mb-4 leading-relaxed">
            {errorMsg}
          </p>

          {reference && (
            <div className="mb-6 rounded-lg bg-gray-50 border border-gray-200 p-3 text-left">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                Payment Reference
              </span>
              <p className="font-mono text-xs text-gray-700 break-all mt-0.5">
                {reference}
              </p>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            {reference && (
              <CustomButton
                variant="primary"
                onClick={handleRetry}
                disabled={verifyMutation.isPending}
                loading={verifyMutation.isPending}
                className="w-full flex items-center justify-center gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Retry Verification</span>
              </CustomButton>
            )}
            <CustomButton
              variant="outline"
              as="link"
              href={DASHBOARD_ROUTE}
              className="w-full"
            >
              Go to Dashboard
            </CustomButton>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-sky-50 text-primary">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
        </div>
        <h2 className="text-xl font-bold text-gray-900 mb-2">
          Verifying Your Payment
        </h2>
        <p className="text-sm text-gray-600 mb-4">
          Please wait while we confirm your transaction with the payment gateway...
        </p>
        {reference && (
          <p className="font-mono text-xs text-gray-400">
            Ref: {reference}
          </p>
        )}
      </div>
    </div>
  );
}
