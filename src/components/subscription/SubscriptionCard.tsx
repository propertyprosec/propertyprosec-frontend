"use client";

import React from "react";
import CustomButton from "../buttons/CustomButton";
import { Check } from "lucide-react";
import SubscriptionsTabsList from "./SubscriptionsTabsList";
import { showToaster } from "@/lib/general";
import { Plan } from "@/interface/payment";
import { formatPrice } from "@/lib/payment";
import { useRouter } from "next/navigation";
import { useUser } from "@/hooks/useUser";
import { useMutation } from "@tanstack/react-query";
import { initializeTransactionApi } from "@/services/payment.service";
import { getPaymentCallbackUrl } from "@/constants/env";

interface SubscriptionPlanData {
  plan: Plan;
  amount: number;
}

interface Props {
  activeTab: string;
  token: string;
  plans: Plan[];
  availableDurations?: number[];
}

const SubscriptionCard: React.FC<Props> = ({
  activeTab = "1",
  plans,
  token,
  availableDurations,
}) => {
  const router = useRouter();
  const { user } = useUser();

  const initializeMutation = useMutation({
    mutationFn: async (data: SubscriptionPlanData) => {
      return await initializeTransactionApi(token, {
        type: "subscription",
        amount: data.amount,
        callbackUrl: getPaymentCallbackUrl("subscription"),
        metadata: {
          planId: data.plan.id,
        },
      });
    },
    onSuccess: (response) => {
      if (response?.data && response.data.authorization_url) {
        router.replace(response.data.authorization_url);
      } else {
        showToaster("Failed to initialize payment", "destructive");
      }
    },
    onError: (error) => {
      console.error("Payment initialization error:", error);
      showToaster(
        "Failed to initialize payment. Please try again.",
        "destructive"
      );
    },
  });

  const handlePlanSelection = async (plan: Plan) => {
    const discountPct = Number(plan.discountPercentage || 0);
    const effectivePrice =
      discountPct > 0
        ? Math.round(plan.price * (1 - discountPct / 100) * 100) / 100
        : plan.price;
    initializeMutation.mutate({ plan, amount: effectivePrice });
  };

  return (
    <div className="max-w-screen-xl mx-auto px-4 py-8 sm:px-6 sm:py-10 lg:px-8 bg-white rounded-2xl border border-gray-200 shadow-sm">
      <div className="text-center max-w-xl mx-auto mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
          Subscription Plans
        </h1>
        <p className="text-sm text-gray-500 mt-1.5">
          Choose a billing cycle and plan that fits your property listing volume.
        </p>
      </div>
      <div className="mb-10">
        <SubscriptionsTabsList
          isActiveTab={activeTab}
          durations={availableDurations}
        />
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:items-stretch lg:grid-cols-3">
        {plans.map((plan, index) => {
          const isPopular =
            typeof plan.isPopular === "boolean" ? plan.isPopular : index === 1;
          const discountPct = Number(plan.discountPercentage || 0);
          const effectivePrice =
            discountPct > 0
              ? Math.round(plan.price * (1 - discountPct / 100) * 100) / 100
              : plan.price;
          const isCurrentPlan =
            user?.subscription?.plan?.id === plan.id &&
            user?.subscriptionStatus === "active";

          return (
            <div
              key={index}
              className={`relative rounded-2xl flex flex-col justify-between transition-all ${
                isPopular
                  ? "border-2 border-primary bg-white shadow-md"
                  : "border border-gray-200 bg-white shadow-sm hover:border-gray-300"
              }`}
            >
              {isPopular && (
                <div className="absolute -top-3 left-6 bg-primary text-white text-[11px] font-semibold uppercase tracking-wider px-3 py-0.5 rounded-full">
                  Recommended
                </div>
              )}

              <div className="p-6 border-b border-gray-100">
                <h2 className="text-lg font-bold text-gray-900 break-words">
                  {plan.name}
                  <span className="sr-only">Plan</span>
                </h2>

                <div className="mt-4 flex flex-wrap items-baseline gap-2">
                  <strong className="text-3xl font-bold text-gray-900 tracking-tight">
                    {formatPrice(effectivePrice || 0, plan.currency || "NGN")}
                  </strong>
                  {discountPct > 0 && (
                    <span className="text-sm text-gray-400 line-through">
                      {formatPrice(plan.price || 0, plan.currency || "NGN")}
                    </span>
                  )}
                  <span className="text-xs font-medium text-gray-500">
                    / {plan.duration === 1 ? "month" : `${plan.duration} months`}
                  </span>
                  {discountPct > 0 && (
                    <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                      -{discountPct}% off
                    </span>
                  )}
                </div>
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-4">
                    Included features
                  </p>

                  <ul className="space-y-3 mb-6">
                    {plan.features.map((feature, featureIndex) => (
                      <li key={featureIndex} className="flex items-start gap-2.5 text-sm">
                        <Check
                          className={`${
                            feature
                              ? "size-4 text-primary shrink-0 mt-0.5"
                              : "invisible"
                          }`}
                        />
                        <span className="text-gray-700 break-words">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <CustomButton
                  variant={isPopular ? "primary" : "outline"}
                  className="w-full"
                  onClick={() => handlePlanSelection(plan)}
                  disabled={
                    isCurrentPlan ||
                    plan.name?.toLowerCase() === "free" ||
                    initializeMutation.isPending
                  }
                >
                  {initializeMutation.isPending
                    ? "Processing..."
                    : isCurrentPlan
                    ? "Current Plan"
                    : "Select Plan"}
                </CustomButton>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SubscriptionCard;
