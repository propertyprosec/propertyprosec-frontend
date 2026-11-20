"use client";

import React from "react";
import TableSearch from "../tables/TableSearch";
import CustomTable from "../tables/CustomTable";
import { formatDate } from "@/lib/date";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Stat, StatsWrapper } from "../misc/Stat";
import TopHeading from "../misc/TopHeading";
import { ISubscriptionWithUser } from "@/services/subscriptions.service";
import { ADMIN_SUBSCRIPTION_ROUTE } from "@/constants/routes";
import { formatPrice } from "@/lib/payment";

interface Props {
  initialSubscriptions?: ISubscriptionWithUser[];
  totalSubscriptions?: number;
  activeSubscriptions?: number;
  expiredSubscriptions?: number;
}

const SubscriptionsList = (props: Props) => {
  const router = useRouter();
  const subscriptions = props.initialSubscriptions || [];
  const totalSubscriptions = props.totalSubscriptions || 0;
  const activeSubscriptions = props.activeSubscriptions || 0;
  const expiredSubscriptions = props.expiredSubscriptions || 0;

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

  const calculateStats = () => {
    const total = subscriptions.length;
    const active = subscriptions.filter(
      (sub) => calculateStatus(sub.endDate) === "active"
    ).length;
    const expired = total - active;

    return {
      total: totalSubscriptions || total,
      active: activeSubscriptions || active,
      expired: expiredSubscriptions || expired,
    };
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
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

  const stats = calculateStats();

  return (
    <div className="space-y-6">
      <div>
        <TopHeading title="Subscriptions" />
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Monitor active and expired user subscription plans across the platform.
        </p>
      </div>

      <StatsWrapper>
        <Stat
          title="Total Subscriptions"
          value={String(stats.total)}
          subtitle="All plan purchases"
        />
        <Stat
          title="Active Subscriptions"
          value={String(stats.active)}
          subtitle="Currently valid plans"
        />
        <Stat
          title="Expired Subscriptions"
          value={String(stats.expired)}
          subtitle="Past end date"
        />
      </StatsWrapper>

      <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-2xs">
        <TableSearch
          title=""
          placeholder="Search by user name or plan name..."
        />

        <CustomTable
          tableData={subscriptions?.map((subscription, index) => {
            const status = calculateStatus(subscription.endDate);

            return {
              id: subscription.id || `subscription-${index}`,
              user:
                subscription.user?.fullName ||
                (subscription.user as any)?.full_name ||
                "N/A",
              email: subscription.user?.email || "N/A",
              plan: subscription.plan?.name || "N/A",
              price: formatPrice(subscription.plan?.price || 0),
              duration: `${subscription.plan?.duration || 0} months`,
              startDate: subscription.startDate
                ? formatDate(subscription.startDate)
                : "N/A",
              endDate: subscription.endDate
                ? formatDate(subscription.endDate)
                : "N/A",
              status: (
                <span
                  className={cn(
                    "inline-flex items-center capitalize px-2.5 py-1 rounded-full text-xs font-medium",
                    getStatusColor(status)
                  )}
                >
                  {status}
                </span>
              ),
            };
          })}
          hiddenColumns={["id"]}
          isClickable
          emptyTableTitle="No subscriptions yet"
          emptyTableDescription="User subscription records will appear here once purchased."
          onRowClick={(item) => {
            router.push(`${ADMIN_SUBSCRIPTION_ROUTE}/${item.id}`);
          }}
        />
      </div>
    </div>
  );
};

export default SubscriptionsList;
