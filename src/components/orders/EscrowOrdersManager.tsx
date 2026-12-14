"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useUser } from "@/hooks/useUser";
import { IOrder, OrderStatus } from "@/interface/order";
import {
  adminPayOrder,
  adminRefundOrder,
  adminWithholdOrder,
  fetchOrders,
  markOrderDelivered,
  submitOrderFeedback,
} from "@/services/order.service";
import { formatPrice } from "@/lib/payment";
import { extractServerErrorMessage } from "@/lib/general";
import {
  getJourneyConfig,
  PropertyJourneyConfig,
} from "@/lib/propertyJourney";
import { cn } from "@/lib/utils";
import { toast } from "../ui/use-toast";
import CustomButton from "../buttons/CustomButton";
import EmptyState from "../misc/Empty";
import { Input } from "@/components/ui/input";
import {
  Check,
  ChevronDown,
  ChevronUp,
  ListFilter,
  MapPin,
} from "lucide-react";

interface Props {
  mode: "buyer" | "vendor" | "admin";
  title?: string;
  subtitle?: string;
}

const STATUS_FILTERS: Array<{ label: string; value: "ALL" | OrderStatus }> = [
  { label: "All Orders", value: "ALL" },
  { label: "In Escrow", value: "IN_ESCROW" },
  { label: "Delivered", value: "DELIVERED" },
  { label: "Disputed", value: "DISPUTED" },
  { label: "Withheld", value: "WITHHELD" },
  { label: "Released", value: "RELEASED" },
  { label: "Refunded", value: "REFUNDED" },
];

function getStatusPill(status: OrderStatus) {
  switch (status) {
    case "RELEASED":
      return {
        wrap: "bg-emerald-50 text-emerald-700",
        dot: "bg-emerald-500",
      };
    case "DELIVERED":
      return {
        wrap: "bg-primary/10 text-primary",
        dot: "bg-primary",
      };
    case "IN_ESCROW":
      return {
        wrap: "bg-amber-50 text-amber-700",
        dot: "bg-amber-500",
      };
    case "DISPUTED":
    case "WITHHELD":
      return {
        wrap: "bg-red-50 text-red-700",
        dot: "bg-red-500",
      };
    case "REFUNDED":
    default:
      return {
        wrap: "bg-gray-100 text-gray-600",
        dot: "bg-gray-400",
      };
  }
}

function formatDateShort(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

type EscrowStepState = "done" | "current" | "issue" | "upcoming";

function resolveEscrowStepStates(
  order: IOrder
): [EscrowStepState, EscrowStepState, EscrowStepState, EscrowStepState] {
  switch (order.status) {
    case "RELEASED":
      return ["done", "done", "done", "done"];
    case "DELIVERED":
      return ["done", "done", "current", "upcoming"];
    case "DISPUTED":
    case "WITHHELD":
      return [
        "done",
        order.deliveredAt ? "done" : "current",
        "issue",
        "upcoming",
      ];
    case "REFUNDED":
      return ["done", "upcoming", "issue", "upcoming"];
    case "IN_ESCROW":
    default:
      return ["done", "current", "upcoming", "upcoming"];
  }
}

const EscrowOrderProgress: React.FC<{
  order: IOrder;
  journey: PropertyJourneyConfig;
}> = ({ order, journey }) => {
  const stepStates = resolveEscrowStepStates(order);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
      {journey.escrowSteps.map((step, index) => {
        const state = stepStates[index];
        return (
          <div key={step.title} className="flex items-start gap-2.5 min-w-0">
            <span
              className={cn(
                "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold",
                state === "done"
                  ? "bg-emerald-600 text-white"
                  : state === "current"
                    ? "bg-primary text-white"
                    : state === "issue"
                      ? "bg-red-600 text-white"
                      : "border border-gray-300 bg-white text-gray-400"
              )}
            >
              {state === "done" ? (
                <Check className="h-3 w-3 stroke-[2.5]" />
              ) : (
                index + 1
              )}
            </span>
            <div className="min-w-0">
              <p
                className={cn(
                  "text-xs font-medium line-clamp-1",
                  state === "upcoming" ? "text-gray-400" : "text-gray-900"
                )}
              >
                {step.title}
              </p>
              <p className="text-[11px] text-gray-500 line-clamp-1">
                {state === "issue" && order.status === "REFUNDED"
                  ? "Refunded"
                  : state === "issue"
                    ? "Under review"
                    : step.description}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};

const BuyerFeedbackBox: React.FC<{
  order: IOrder;
  journey: PropertyJourneyConfig;
  token: string;
  onUpdated: () => void;
}> = ({ order, journey, token, onUpdated }) => {
  const [received, setReceived] = useState<boolean>(true);
  const [satisfied, setSatisfied] = useState<boolean>(true);
  const [complaint, setComplaint] = useState("");

  const needsComplaint = !received || !satisfied;

  const feedbackMutation = useMutation({
    mutationFn: () =>
      submitOrderFeedback(token, order.id, {
        received,
        ...(received ? { satisfied } : {}),
        ...(needsComplaint ? { complaint: complaint.trim() } : {}),
      }),
    onSuccess: (res: any) => {
      toast({
        title: "Feedback Submitted",
        description: res?.message || "Order feedback recorded.",
        variant: "success",
      });
      onUpdated();
    },
    onError: (err) => {
      toast({
        title: "Submission Failed",
        description:
          extractServerErrorMessage(err) || "Could not submit feedback.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (needsComplaint && complaint.trim().length < 10) {
      toast({
        title: "Details Required",
        description: "Please describe the issue (minimum 10 characters).",
        variant: "destructive",
      });
      return;
    }
    feedbackMutation.mutate();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-3.5"
    >
      <div>
        <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-600">
          {journey.buyerFeedbackHeading}
        </h4>
        <p className="text-xs text-gray-500 mt-0.5">
          {journey.buyerFeedbackSubheading}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-gray-700">
            {journey.buyerReceivedQuestion}
          </label>
          <div className="inline-flex w-full rounded-lg border border-gray-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setReceived(true)}
              className={cn(
                "flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                received
                  ? "bg-gray-900 text-white font-semibold"
                  : "text-gray-600 hover:text-gray-900"
              )}
            >
              {journey.buyerReceivedYesLabel}
            </button>
            <button
              type="button"
              onClick={() => {
                setReceived(false);
                setSatisfied(false);
              }}
              className={cn(
                "flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                !received
                  ? "bg-gray-900 text-white font-semibold"
                  : "text-gray-600 hover:text-gray-900"
              )}
            >
              {journey.buyerReceivedNoLabel}
            </button>
          </div>
        </div>

        {received && (
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-gray-700">
              {journey.buyerSatisfiedQuestion}
            </label>
            <div className="inline-flex w-full rounded-lg border border-gray-200 bg-white p-0.5">
              <button
                type="button"
                onClick={() => setSatisfied(true)}
                className={cn(
                  "flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  satisfied
                    ? "bg-gray-900 text-white font-semibold"
                    : "text-gray-600 hover:text-gray-900"
                )}
              >
                Satisfied
              </button>
              <button
                type="button"
                onClick={() => setSatisfied(false)}
                className={cn(
                  "flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  !satisfied
                    ? "bg-gray-900 text-white font-semibold"
                    : "text-gray-600 hover:text-gray-900"
                )}
              >
                Report Issue
              </button>
            </div>
          </div>
        )}
      </div>

      {needsComplaint && (
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-gray-700">
            Issue Details (minimum 10 characters)
          </label>
          <textarea
            rows={3}
            value={complaint}
            onChange={(e) => setComplaint(e.target.value)}
            placeholder="Describe the issue with delivery, documents, or item condition..."
            className="w-full rounded-lg border border-gray-300 bg-white p-2.5 text-sm text-gray-900 focus:border-gray-900 focus:outline-none"
          />
        </div>
      )}

      <div className="flex justify-end">
        <CustomButton
          type="submit"
          variant={needsComplaint ? "destructive" : "primary"}
          loading={feedbackMutation.isPending}
          className="w-auto px-5 text-xs sm:text-sm"
        >
          {needsComplaint
            ? "Submit Dispute"
            : journey.buyerConfirmReleaseLabel}
        </CustomButton>
      </div>
    </form>
  );
};

const EscrowOrdersManager: React.FC<Props> = ({ mode, title, subtitle }) => {
  const { token } = useUser();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<"ALL" | OrderStatus>("ALL");
  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>({});
  const [adminNotes, setAdminNotes] = useState<Record<string, string>>({});

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["escrow-orders", mode, statusFilter],
    queryFn: () =>
      fetchOrders(token || "", {
        role: mode === "admin" ? undefined : mode,
        status: mode === "admin" ? statusFilter : undefined,
        limit: 50,
      }),
    enabled: !!token,
  });

  const orders = useMemo<IOrder[]>(() => {
    const list: IOrder[] = data?.data?.data || [];
    if (mode === "admin" || statusFilter === "ALL") return list;
    return list.filter((o) => o.status === statusFilter);
  }, [data, mode, statusFilter]);

  const invalidateOrders = () => {
    queryClient.invalidateQueries({ queryKey: ["escrow-orders"] });
    refetch();
  };

  const deliverMutation = useMutation({
    mutationFn: ({ orderId }: { orderId: string; toastMessage: string }) =>
      markOrderDelivered(token || "", orderId),
    onSuccess: (_data, variables) => {
      toast({
        title: "Handover Recorded",
        description: variables.toastMessage,
        variant: "success",
      });
      invalidateOrders();
    },
    onError: (err) => {
      toast({
        title: "Update Failed",
        description:
          extractServerErrorMessage(err) || "Could not record handover.",
        variant: "destructive",
      });
    },
  });

  const adminActionMutation = useMutation({
    mutationFn: async ({
      action,
      orderId,
      note,
    }: {
      action: "pay" | "withhold" | "refund";
      orderId: string;
      note?: string;
    }) => {
      if (action === "pay") return adminPayOrder(token || "", orderId, note);
      if (action === "withhold")
        return adminWithholdOrder(token || "", orderId, note);
      return adminRefundOrder(token || "", orderId, note);
    },
    onSuccess: (res: any) => {
      toast({
        title: "Order Updated",
        description: res?.message || "Order resolution saved.",
        variant: "success",
      });
      invalidateOrders();
    },
    onError: (err) => {
      toast({
        title: "Action Failed",
        description:
          extractServerErrorMessage(err) || "Could not update order status.",
        variant: "destructive",
      });
    },
  });

  const defaultHeading =
    mode === "admin"
      ? "Escrow Orders"
      : mode === "vendor"
        ? "Vendor Orders & Deliveries"
        : "Escrow Orders";

  const defaultSubtitle =
    mode === "admin"
      ? "Review delivery timelines and buyer disputes to release payouts, withhold funds, or issue refunds."
      : mode === "vendor"
        ? "Manage paid orders, view buyer delivery details, and mark handovers complete."
        : "Track your property and product orders, confirm receipt, or report an issue before funds are released.";

  if (mode === "admin") {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-gray-900 tracking-tight">
              {title || defaultHeading}
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              {subtitle || defaultSubtitle}
            </p>
          </div>

          <div className="relative inline-flex items-center self-start sm:self-auto shrink-0">
            <ListFilter className="w-4 h-4 text-gray-400 absolute left-3 pointer-events-none" />
            <select
              aria-label="Filter orders by status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "ALL" | OrderStatus)
              }
              className="h-10 pl-9 pr-8 rounded-lg border border-gray-300 bg-white hover:border-gray-400 text-xs sm:text-sm font-medium text-gray-800 appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
            >
              {STATUS_FILTERS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 pointer-events-none" />
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
          {isLoading ? (
            <div className="py-12 text-center text-sm text-gray-500">
              Loading orders...
            </div>
          ) : orders.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No escrow orders found"
                message="No escrow orders match the selected filter."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50/80 text-[11px] font-medium uppercase tracking-wider text-gray-500">
                    <th className="py-3 px-4">Order</th>
                    <th className="py-3 px-4">Parties</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Delivery Due</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {orders.map((order) => {
                    const currency = order.currency || "NGN";
                    const pill = getStatusPill(order.status);
                    const isExpanded = Boolean(expandedMap[order.id]);
                    const canAdminDecide =
                      order.status !== "RELEASED" &&
                      order.status !== "REFUNDED";
                    const itemHref = order.itemId
                      ? order.itemType === "product"
                        ? `/products/${order.itemId}`
                        : `/properties/${order.itemId}`
                      : null;

                    return (
                      <React.Fragment key={order.id}>
                        <tr
                          className={cn(
                            "hover:bg-gray-50/60 transition-colors",
                            order.status === "DISPUTED" &&
                              "border-l-2 border-l-red-500"
                          )}
                        >
                          <td className="py-3.5 px-4 max-w-[230px]">
                            {itemHref ? (
                              <Link
                                href={itemHref}
                                className="font-medium text-gray-900 hover:text-primary truncate block"
                              >
                                {order.itemTitle ||
                                  `Order ${order.id.slice(0, 8)}`}
                              </Link>
                            ) : (
                              <p className="font-medium text-gray-900 truncate">
                                {order.itemTitle ||
                                  `Order ${order.id.slice(0, 8)}`}
                              </p>
                            )}
                            <p className="text-[11px] font-mono text-gray-400 truncate">
                              {order.paymentReference}
                            </p>
                          </td>

                          <td className="py-3.5 px-4 max-w-[210px] text-xs">
                            <p className="font-medium text-gray-900 truncate">
                              Buyer:{" "}
                              {order.buyerName ||
                                order.buyer?.fullName ||
                                "—"}
                            </p>
                            <p className="text-gray-500 truncate">
                              Vendor:{" "}
                              {order.vendor?.fullName ||
                                order.vendor?.email ||
                                "—"}
                            </p>
                          </td>

                          <td className="py-3.5 px-4 text-xs text-gray-600 capitalize whitespace-nowrap">
                            {order.itemType}
                          </td>

                          <td className="py-3.5 px-4 text-xs text-gray-600 whitespace-nowrap">
                            {formatDateShort(order.deliveryDeadline)}
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-700">
                              <span
                                className={cn(
                                  "h-1.5 w-1.5 rounded-full",
                                  pill.dot
                                )}
                              />
                              {(order.status || "UNKNOWN")
                                .replace(/_/g, " ")
                                .toLowerCase()
                                .replace(/\b\w/g, (c) => c.toUpperCase())}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-right font-semibold text-gray-900 tabular-nums whitespace-nowrap">
                            {formatPrice(order.total, currency)}
                          </td>

                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedMap((prev) => ({
                                  ...prev,
                                  [order.id]: !prev[order.id],
                                }))
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                            >
                              <span>
                                {isExpanded
                                  ? "Close"
                                  : canAdminDecide
                                    ? "Resolve"
                                    : "Details"}
                              </span>
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="bg-gray-50/70">
                            <td
                              colSpan={7}
                              className="p-5 border-t border-gray-100 space-y-4 text-xs"
                            >
                              <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                                <div>
                                  <span className="text-gray-500 block">
                                    Listed Price
                                  </span>
                                  <span className="font-semibold text-gray-900 tabular-nums">
                                    {formatPrice(order.price, currency)}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-gray-500 block">
                                    VAT (7.5%)
                                  </span>
                                  <span className="font-semibold text-gray-900 tabular-nums">
                                    {formatPrice(order.vat, currency)}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-gray-500 block">
                                    Platform Fee
                                  </span>
                                  <span className="font-semibold text-gray-900 tabular-nums">
                                    {formatPrice(order.platformFee, currency)}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-gray-500 block">
                                    Vendor Payout
                                  </span>
                                  <span className="font-semibold text-gray-900 tabular-nums">
                                    {formatPrice(order.vendorAmount, currency)}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-gray-500 block">
                                    Affiliate Share
                                  </span>
                                  <span className="font-semibold text-gray-900 tabular-nums">
                                    {formatPrice(
                                      order.affiliateAmount,
                                      currency
                                    )}
                                  </span>
                                </div>
                              </div>

                              <div className="pt-3 border-t border-gray-200 flex flex-wrap gap-x-6 gap-y-1 text-gray-700">
                                <span>
                                  <span className="text-gray-500">
                                    Buyer Email:{" "}
                                  </span>
                                  {order.buyerEmail ||
                                    order.buyer?.email ||
                                    "—"}
                                </span>
                                <span>
                                  <span className="text-gray-500">Phone: </span>
                                  {order.buyerPhone || "—"}
                                </span>
                                {order.deliveryAddress && (
                                  <span>
                                    <span className="text-gray-500">
                                      Delivery Address:{" "}
                                    </span>
                                    {order.deliveryAddress}
                                  </span>
                                )}
                                {order.autoReleaseAt && (
                                  <span>
                                    <span className="text-gray-500">
                                      Auto-release:{" "}
                                    </span>
                                    {formatDateShort(order.autoReleaseAt)}
                                  </span>
                                )}
                              </div>

                              {order.complaint && (
                                <div className="rounded-lg bg-red-50/80 border border-red-200 px-3.5 py-2.5 text-red-800">
                                  <span className="font-semibold">
                                    Reported issue:{" "}
                                  </span>
                                  {order.complaint}
                                </div>
                              )}

                              {order.resolution && (
                                <div className="rounded-lg bg-white border border-gray-200 px-3.5 py-2.5 text-gray-700">
                                  <span className="font-semibold text-gray-900">
                                    Resolution:{" "}
                                  </span>
                                  {order.resolution.replace(/_/g, " ")}
                                  {order.resolutionNote
                                    ? ` — ${order.resolutionNote}`
                                    : ""}{" "}
                                  ({formatDateShort(order.resolvedAt)})
                                </div>
                              )}

                              {canAdminDecide && (
                                <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                                  <Input
                                    type="text"
                                    value={adminNotes[order.id] || ""}
                                    onChange={(e) =>
                                      setAdminNotes((prev) => ({
                                        ...prev,
                                        [order.id]: e.target.value,
                                      }))
                                    }
                                    placeholder="Optional resolution note..."
                                    className="flex-1 h-9 text-xs bg-white"
                                  />
                                  <div className="flex flex-wrap gap-2 shrink-0 justify-end">
                                    <CustomButton
                                      type="button"
                                      variant="primary"
                                      loading={adminActionMutation.isPending}
                                      onClick={() =>
                                        adminActionMutation.mutate({
                                          action: "pay",
                                          orderId: order.id,
                                          note: adminNotes[order.id],
                                        })
                                      }
                                      className="w-auto px-3.5 py-1.5 text-xs"
                                    >
                                      Release Payout
                                    </CustomButton>
                                    <CustomButton
                                      type="button"
                                      variant="secondary"
                                      loading={adminActionMutation.isPending}
                                      onClick={() =>
                                        adminActionMutation.mutate({
                                          action: "withhold",
                                          orderId: order.id,
                                          note: adminNotes[order.id],
                                        })
                                      }
                                      className="w-auto px-3.5 py-1.5 text-xs"
                                    >
                                      Withhold
                                    </CustomButton>
                                    <CustomButton
                                      type="button"
                                      variant="destructive"
                                      loading={adminActionMutation.isPending}
                                      onClick={() =>
                                        adminActionMutation.mutate({
                                          action: "refund",
                                          orderId: order.id,
                                          note: adminNotes[order.id],
                                        })
                                      }
                                      className="w-auto px-3.5 py-1.5 text-xs"
                                    >
                                      Refund Buyer
                                    </CustomButton>
                                  </div>
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Bar — matches TabbedListingView */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-gray-200 shadow-2xs">
        <div>
          <h1 className="font-bold text-xl sm:text-2xl text-gray-900 tracking-tight">
            {title || defaultHeading}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            {subtitle || defaultSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="relative inline-flex items-center">
            <ListFilter className="w-4 h-4 text-gray-400 absolute left-3 pointer-events-none" />
            <select
              aria-label="Filter orders by status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "ALL" | OrderStatus)
              }
              className="h-10 pl-9 pr-8 rounded-xl border border-gray-200 bg-gray-50/80 hover:bg-white text-xs sm:text-sm font-medium text-gray-800 appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
            >
              {STATUS_FILTERS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Main Orders Container — matches TabbedListingView */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-2xs">
        {isLoading ? (
          <div className="py-10 text-center text-sm text-gray-500">
            Loading orders...
          </div>
        ) : orders.length === 0 ? (
          <EmptyState
            title="No escrow orders found"
            message={
              mode === "vendor"
                ? "Paid orders placed on your properties or products will appear here."
                : "You don't have any orders matching this filter yet."
            }
          />
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const currency = order.currency || "NGN";
              const journey = getJourneyConfig({
                itemType: order.itemType,
                categoryName: order.propertyCategory,
                propertyType: order.propertyType,
              });
              const pill = getStatusPill(order.status);
              const isExpanded = Boolean(expandedMap[order.id]);

              const canBuyerFeedback =
                mode === "buyer" &&
                (order.status === "IN_ESCROW" || order.status === "DELIVERED");
              const canVendorDeliver =
                mode === "vendor" && order.status === "IN_ESCROW";

              const itemHref = order.itemId
                ? order.itemType === "product"
                  ? `/products/${order.itemId}`
                  : `/properties/${order.itemId}`
                : null;

              return (
                <div
                  key={order.id}
                  className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5 shadow-sm space-y-4"
                >
                  {/* Top Row */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-gray-100 pb-3.5">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-medium capitalize text-gray-600 bg-gray-100 px-2 py-0.5 rounded">
                          {order.itemType}
                        </span>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                            pill.wrap
                          )}
                        >
                          <span
                            className={cn("h-1.5 w-1.5 rounded-full", pill.dot)}
                          />
                          {(order.status || "UNKNOWN")
                            .replace(/_/g, " ")
                            .toLowerCase()
                            .replace(/\b\w/g, (c) => c.toUpperCase())}
                        </span>
                        <span className="text-xs text-gray-400">
                          Ref: {order.paymentReference}
                        </span>
                      </div>

                      {itemHref ? (
                        <Link
                          href={itemHref}
                          className="block text-base font-semibold text-gray-900 hover:text-primary transition-colors truncate"
                        >
                          {order.itemTitle || `Order ${order.id.slice(0, 8)}`}
                        </Link>
                      ) : (
                        <h3 className="text-base font-semibold text-gray-900 truncate">
                          {order.itemTitle || `Order ${order.id.slice(0, 8)}`}
                        </h3>
                      )}
                    </div>

                    <div className="text-left sm:text-right shrink-0">
                      <p className="text-lg font-bold text-primary tracking-tight">
                        {formatPrice(
                          mode === "vendor" ? order.vendorAmount : order.total,
                          currency
                        )}
                      </p>
                      <p className="text-[11px] text-gray-500">
                        {mode === "vendor"
                          ? "Your net payout"
                          : "Total paid (incl. VAT)"}
                      </p>
                    </div>
                  </div>

                  {/* Clean Minimalist 4-Step Progress */}
                  <EscrowOrderProgress order={order} journey={journey} />

                  {/* Summary Strip + Breakdown Toggle */}
                  <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-600">
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
                      <span>
                        Delivery due:{" "}
                        <strong className="font-semibold text-gray-800">
                          {formatDateShort(order.deliveryDeadline)}
                        </strong>
                      </span>
                      {order.deliveredAt && (
                        <span>
                          Delivered:{" "}
                          <strong className="font-semibold text-gray-800">
                            {formatDateShort(order.deliveredAt)}
                          </strong>
                        </span>
                      )}
                      {order.deliveryAddress && (
                        <span className="inline-flex items-center gap-1 text-gray-500">
                          <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                          <span className="truncate max-w-[240px]">
                            {order.deliveryAddress}
                          </span>
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedMap((prev) => ({
                          ...prev,
                          [order.id]: !prev[order.id],
                        }))
                      }
                      className="inline-flex items-center gap-1 text-xs font-medium text-gray-600 hover:text-gray-900"
                    >
                      <span>{isExpanded ? "Hide details" : "Order details"}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  {/* Collapsible Role-Scoped Payment & Contact Breakdown */}
                  {isExpanded && (
                    <div className="rounded-xl bg-gray-50 border border-gray-200/80 p-4 space-y-3 text-xs">
                      {mode === "vendor" ? (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <span className="text-gray-500 block">
                              Sale Price
                            </span>
                            <span className="font-semibold text-gray-900">
                              {formatPrice(order.price, currency)}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-500 block">
                              Service & Settlement Fee
                            </span>
                            <span className="font-medium text-gray-700">
                              -{formatPrice(order.platformFee, currency)}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-500 block">
                              Your Net Payout
                            </span>
                            <span className="font-semibold text-gray-900">
                              {formatPrice(order.vendorAmount, currency)}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          <div>
                            <span className="text-gray-500 block">
                              Item Price
                            </span>
                            <span className="font-semibold text-gray-900">
                              {formatPrice(order.price, currency)}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-500 block">
                              VAT (7.5%)
                            </span>
                            <span className="font-semibold text-gray-900">
                              {formatPrice(order.vat, currency)}
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-500 block">
                              Escrow Protection
                            </span>
                            <span className="font-medium text-emerald-700">
                              Included
                            </span>
                          </div>
                          <div>
                            <span className="text-gray-500 block">
                              Total Paid
                            </span>
                            <span className="font-semibold text-gray-900">
                              {formatPrice(order.total, currency)}
                            </span>
                          </div>
                        </div>
                      )}

                      {mode === "vendor" && (
                        <div className="pt-3 border-t border-gray-200 flex flex-wrap gap-x-6 gap-y-1 text-gray-700">
                          <span>
                            <span className="text-gray-500">Buyer: </span>
                            <strong className="text-gray-900">
                              {order.buyerName || order.buyer?.fullName || "—"}
                            </strong>
                          </span>
                          <span>
                            <span className="text-gray-500">Email: </span>
                            {order.buyerEmail || order.buyer?.email || "—"}
                          </span>
                          <span>
                            <span className="text-gray-500">Phone: </span>
                            {order.buyerPhone || "—"}
                          </span>
                        </div>
                      )}

                      {order.autoReleaseAt && (
                        <p className="text-gray-500 pt-1">
                          Auto-release date:{" "}
                          <span className="font-medium text-gray-700">
                            {formatDateShort(order.autoReleaseAt)}
                          </span>
                        </p>
                      )}
                    </div>
                  )}

                  {/* Complaint / Resolution Notes */}
                  {order.complaint && (
                    <div className="rounded-lg bg-red-50/70 border border-red-200/70 px-3.5 py-2.5 text-xs text-red-800">
                      <span className="font-semibold">Reported issue: </span>
                      {order.complaint}
                    </div>
                  )}

                  {order.resolution && (
                    <div className="rounded-lg bg-gray-50 border border-gray-200 px-3.5 py-2.5 text-xs text-gray-700">
                      <span className="font-semibold text-gray-900">
                        Resolution:{" "}
                      </span>
                      {order.resolution.replace(/_/g, " ")}
                      {order.resolutionNote ? ` — ${order.resolutionNote}` : ""}{" "}
                      ({formatDateShort(order.resolvedAt)})
                    </div>
                  )}

                  {/* Vendor Delivery Button */}
                  {canVendorDeliver && (
                    <div className="flex justify-end pt-1">
                      <CustomButton
                        type="button"
                        onClick={() =>
                          deliverMutation.mutate({
                            orderId: order.id,
                            toastMessage: journey.vendorDeliveredToast,
                          })
                        }
                        loading={deliverMutation.isPending}
                        className="w-auto px-5 text-xs sm:text-sm"
                      >
                        {journey.vendorDeliverButtonLabel}
                      </CustomButton>
                    </div>
                  )}

                  {/* Buyer Feedback Form */}
                  {canBuyerFeedback && token && (
                    <BuyerFeedbackBox
                      order={order}
                      journey={journey}
                      token={token}
                      onUpdated={invalidateOrders}
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default EscrowOrdersManager;
