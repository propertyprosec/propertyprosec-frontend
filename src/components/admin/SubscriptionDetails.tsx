"use client";

import React from "react";
import TopHeading from "../misc/TopHeading";
import { formatDate } from "@/lib/date";
import { cn } from "@/lib/utils";
import { ISubscriptionWithUser } from "@/services/subscriptions.service";
import CustomButton from "../buttons/CustomButton";
import { useRouter } from "next/navigation";
import { ADMIN_SUBSCRIPTION_ROUTE } from "@/constants/routes";
import { formatPrice } from "@/lib/payment";

interface Props {
  subscription: ISubscriptionWithUser;
}

const SubscriptionDetails = ({ subscription }: Props) => {
  const router = useRouter();

  const calculateStatus = (endDate: string): "active" | "expired" => {
    const now = new Date();
    const end = new Date(endDate);
    return end > now ? "active" : "expired";
  };

  const calculateDaysRemaining = (endDate: string): number => {
    const now = new Date();
    const end = new Date(endDate);
    const diffTime = end.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  };

  const isExpired = (endDate: string): boolean => {
    return calculateStatus(endDate) === "expired";
  };

  const status = calculateStatus(subscription.endDate);
  const daysRemaining = calculateDaysRemaining(subscription.endDate);
  const expired = isExpired(subscription.endDate);

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "active":
        return "bg-emerald-50 text-emerald-700 border border-emerald-200";
      case "expired":
      case "cancelled":
        return "bg-red-50 text-red-700 border border-red-200";
      case "pending":
        return "bg-amber-50 text-amber-700 border border-amber-200";
      default:
        return "bg-gray-100 text-gray-600";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-gray-200 shadow-xs">
        <div>
          <TopHeading title="Subscription Details" />
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Review subscriber profile, active plan terms, and billing timeline.
          </p>
        </div>
        <CustomButton
          variant="outline"
          className="w-auto px-4 "
          onClick={() => router.push(ADMIN_SUBSCRIPTION_ROUTE)}
        >
          ← Back to Subscriptions
        </CustomButton>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* User Information Card */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs">
          <h2 className="text-base font-semibold mb-4 text-gray-900 pb-3 border-b border-gray-100">
            Subscriber Information
          </h2>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                Full Name
              </label>
              <p className="text-sm text-gray-900 font-semibold mt-0.5">
                {subscription.user?.fullName || "N/A"}
              </p>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                Email
              </label>
              <p className="text-sm text-gray-900 mt-0.5">
                {subscription.user?.email || "N/A"}
              </p>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                Phone Number
              </label>
              <p className="text-sm text-gray-900 mt-0.5">
                {subscription.user?.phoneNumber || "N/A"}
              </p>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                State of Residence
              </label>
              <p className="text-sm text-gray-900 mt-0.5">
                {subscription.user?.stateOfResidence || "N/A"}
              </p>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                User Role
              </label>
              <p className="text-sm text-gray-900 capitalize mt-0.5">
                {subscription.user?.role || "N/A"}
              </p>
            </div>
          </div>
        </div>

        {/* Subscription Information Card */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-xs">
          <h2 className="text-base font-semibold mb-4 text-gray-900 pb-3 border-b border-gray-100">
            Subscription Information
          </h2>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                Subscription ID
              </label>
              <p className="text-gray-900 font-mono text-xs mt-0.5">
                {subscription.id}
              </p>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wider block mb-1">
                Status
              </label>
              <span
                className={cn(
                  "inline-flex items-center capitalize px-2.5 py-1 rounded-full text-xs font-medium",
                  getStatusColor(status)
                )}
              >
                {status}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Start Date
                </label>
                <p className="text-sm text-gray-900 mt-0.5">
                  {formatDate(subscription.startDate)}
                </p>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                  End Date
                </label>
                <p className="text-sm text-gray-900 mt-0.5">
                  {formatDate(subscription.endDate)}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Days Remaining
                </label>
                <p
                  className={cn("text-sm font-semibold mt-0.5", {
                    "text-red-600": expired || daysRemaining <= 7,
                    "text-amber-600": daysRemaining > 7 && daysRemaining <= 30,
                    "text-emerald-600": daysRemaining > 30,
                  })}
                >
                  {expired ? "Expired" : `${daysRemaining} days`}
                </p>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Total Price
                </label>
                <p className="text-sm text-gray-900 font-bold mt-0.5">
                  {formatPrice(subscription.totalPrice || 0)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Plan Information Card */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 lg:col-span-2 shadow-xs">
          <h2 className="text-base font-semibold mb-4 text-gray-900 pb-3 border-b border-gray-100">
            Plan Details
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                Plan Name
              </label>
              <p className="text-gray-900 font-bold text-lg mt-0.5">
                {subscription.plan?.name || "N/A"}
              </p>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                Price
              </label>
              <p className="text-primary font-bold text-lg mt-0.5">
                {formatPrice(subscription.plan?.price || 0)}
              </p>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                Duration
              </label>
              <p className="text-gray-900 font-semibold text-base mt-0.5">
                {subscription.plan?.duration || 0} days
              </p>
            </div>
          </div>

          {subscription.plan?.features &&
            subscription.plan.features.length > 0 && (
              <div className="mt-6 pt-4 border-t border-gray-100">
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider block mb-3">
                  Plan Features
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {subscription.plan.features.map((feature, index) => (
                    <div key={index} className="flex items-center gap-2.5">
                      <div className="w-2 h-2 bg-emerald-500 rounded-full shrink-0"></div>
                      <span className="text-sm text-gray-700">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default SubscriptionDetails;
