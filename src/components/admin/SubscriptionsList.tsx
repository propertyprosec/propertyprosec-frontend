"use client";

import React, { useState, useTransition } from "react";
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
import { IAdminPlan } from "@/interface/admin";
import PlansPricingManager from "./PlansPricingManager";
import { grantUserSubscriptionAction } from "@/actions/admin-flexibility";
import { showToaster } from "@/lib/general";
import CustomButton from "../buttons/CustomButton";
import { Gift, X } from "lucide-react";
import { SelectField } from "@/components/ui/select-field";
import { Input } from "@/components/ui/input";

interface Props {
  initialSubscriptions?: ISubscriptionWithUser[];
  totalSubscriptions?: number;
  activeSubscriptions?: number;
  expiredSubscriptions?: number;
  plans?: IAdminPlan[];
  durations?: number[];
  initialView?: "subscribers" | "plans";
}

const SubscriptionsList = (props: Props) => {
  const router = useRouter();
  const [activeView, setActiveView] = useState<"subscribers" | "plans">(
    props.initialView || "plans"
  );
  const [grantModalOpen, setGrantModalOpen] = useState(false);
  const [grantUserId, setGrantUserId] = useState("");
  const [grantPlanId, setGrantPlanId] = useState(props.plans?.[0]?.id || "");
  const [grantMonths, setGrantMonths] = useState("");
  const [grantNote, setGrantNote] = useState("");
  const [isPending, startTransition] = useTransition();

  const subscriptions = props.initialSubscriptions || [];
  const totalSubscriptions = props.totalSubscriptions || 0;
  const activeSubscriptions = props.activeSubscriptions || 0;
  const expiredSubscriptions = props.expiredSubscriptions || 0;
  const plans = props.plans || [];
  const durations = props.durations || [1, 3, 6];

  const calculateStatus = (endDate: string): "active" | "expired" => {
    const now = new Date();
    const end = new Date(endDate);
    return end > now ? "active" : "expired";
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

  const handleGrantSubscription = (e: React.FormEvent) => {
    e.preventDefault();
    if (!grantUserId.trim() || !grantPlanId) {
      showToaster("User ID and Plan are required", "destructive");
      return;
    }

    startTransition(async () => {
      const res: any = await grantUserSubscriptionAction(grantUserId.trim(), {
        planId: grantPlanId,
        ...(grantMonths ? { durationMonths: Number(grantMonths) } : {}),
        ...(grantNote.trim() ? { note: grantNote.trim() } : {}),
      });
      if (res?.success === false || res?.requestFail) {
        showToaster(res?.message || "Failed to grant subscription", "destructive");
        return;
      }
      showToaster(res?.message || "Subscription granted successfully", "success");
      setGrantModalOpen(false);
      setGrantUserId("");
      setGrantNote("");
      router.refresh();
    });
  };

  const stats = calculateStats();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <TopHeading title="Subscriptions & Plan Pricing" />
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Configure plan prices, discounts, post limits, billing durations, and manage subscriber access.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1">
            <button
              type="button"
              onClick={() => setActiveView("plans")}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer",
                activeView === "plans"
                  ? "bg-primary text-white"
                  : "text-gray-600 hover:text-gray-900"
              )}
            >
              Plans & Pricing ({plans.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveView("subscribers")}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer",
                activeView === "subscribers"
                  ? "bg-primary text-white"
                  : "text-gray-600 hover:text-gray-900"
              )}
            >
              Subscribers ({stats.total})
            </button>
          </div>

          <CustomButton
            type="button"
            variant="outline"
            className="w-auto px-3.5 py-2 text-xs sm:text-sm"
            onClick={() => setGrantModalOpen(true)}
          >
            <span className="inline-flex items-center gap-1.5">
              <Gift className="w-4 h-4" />
              Grant Plan to User
            </span>
          </CustomButton>
        </div>
      </div>

      <StatsWrapper>
        <Stat
          title="Configured Plans"
          value={String(plans.filter((p) => p.isActive !== false).length)}
          subtitle={`${plans.length} total plan variants`}
          active={activeView === "plans"}
          onClick={() => setActiveView("plans")}
        />
        <Stat
          title="Total Subscriptions"
          value={String(stats.total)}
          subtitle="All plan purchases & grants"
          active={activeView === "subscribers"}
          onClick={() => setActiveView("subscribers")}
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

      {activeView === "plans" ? (
        <PlansPricingManager plans={plans} durations={durations} />
      ) : (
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
            emptyTableDescription="User subscription records will appear here once purchased or granted."
            onRowClick={(item) => {
              router.push(`${ADMIN_SUBSCRIPTION_ROUTE}/${item.id}`);
            }}
          />
        </div>
      )}

      {grantModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-base font-bold text-gray-900">
                Grant or Extend User Subscription
              </h3>
              <button
                type="button"
                onClick={() => setGrantModalOpen(false)}
                className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleGrantSubscription} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  User ID (UUID from Users page)
                </label>
                <Input
                  type="text"
                  required
                  placeholder="e.g. 550e8400-e29b-41d4-a716-..."
                  value={grantUserId}
                  onChange={(e) => setGrantUserId(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Select Plan
                </label>
                <SelectField
                  required
                  value={grantPlanId}
                  onChange={(e) => setGrantPlanId(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="">Choose plan...</option>
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {p.duration}m ({formatPrice(p.price)})
                    </option>
                  ))}
                </SelectField>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Override Duration in Months (Optional)
                </label>
                <Input
                  type="number"
                  min={1}
                  max={60}
                  placeholder="Defaults to selected plan duration"
                  value={grantMonths}
                  onChange={(e) => setGrantMonths(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Admin Note (Optional)
                </label>
                <Input
                  type="text"
                  placeholder="Reason for complimentary or manual activation"
                  value={grantNote}
                  onChange={(e) => setGrantNote(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <CustomButton
                  type="button"
                  variant="tertiary"
                  className="w-auto px-4"
                  onClick={() => setGrantModalOpen(false)}
                >
                  Cancel
                </CustomButton>
                <CustomButton
                  type="submit"
                  variant="primary"
                  disabled={isPending}
                  className="w-auto px-4"
                >
                  {isPending ? "Granting..." : "Activate Subscription"}
                </CustomButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SubscriptionsList;
