import ErrorDisplay from "@/components/misc/ErrorDisplay";
import { adminGuard } from "@/lib/admin";
import { fetchAllSubscriptions } from "@/services/subscriptions.service";
import { fetchAdminPlans } from "@/services/admin-flexibility.service";
import React from "react";
import SubscriptionsList from "@/components/admin/SubscriptionsList";

interface IProps {
  searchParams: {
    search?: string;
    page?: string;
    limit?: string;
    status?: string;
    view?: string;
    [key: string]: string | string[] | undefined;
  };
}

export default async function SubscriptionsListWrapper({
  searchParams,
}: IProps) {
  const { token } = await adminGuard();

  const [subscriptions, adminPlansRes] = await Promise.all([
    fetchAllSubscriptions(
      token,
      {
        search: searchParams.search,
        page: searchParams.page ? parseInt(searchParams.page) : 1,
        limit: searchParams.limit ? parseInt(searchParams.limit) : 50,
        status: searchParams.status,
      },
      {
        cache: "no-store",
        next: { tags: ["subscriptions", "admin-subscriptions"] },
      }
    ),
    fetchAdminPlans(token, { cache: "no-store" }),
  ]);

  if (!subscriptions?.success && !adminPlansRes?.success) {
    return (
      <ErrorDisplay message="An error occurred while fetching subscriptions and plans" />
    );
  }

  const subscriptionData = subscriptions?.data?.data || [];
  const statistics = subscriptions?.data?.statistics;
  const plans = adminPlansRes?.data?.plans || [];
  const durations = adminPlansRes?.data?.durations || [1, 3, 6];

  return (
    <SubscriptionsList
      initialSubscriptions={subscriptionData}
      totalSubscriptions={statistics?.totalSubscriptions}
      activeSubscriptions={statistics?.activeSubscriptions}
      expiredSubscriptions={statistics?.expiredSubscriptions}
      plans={plans}
      durations={durations}
      initialView={searchParams.view === "plans" ? "plans" : "subscribers"}
    />
  );
}
