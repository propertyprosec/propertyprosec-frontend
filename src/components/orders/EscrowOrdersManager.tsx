"use client";

import React, { useState } from "react";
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
import { toast } from "../ui/use-toast";
import CustomButton from "../buttons/CustomButton";
import EmptyState from "../misc/Empty";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  MapPin,
  PackageCheck,
  ShieldCheck,
  UserCheck,
  XCircle,
} from "lucide-react";

interface Props {
  mode: "buyer" | "vendor" | "admin";
  title?: string;
  subtitle?: string;
}

const ADMIN_STATUS_TABS: Array<"ALL" | OrderStatus> = [
  "ALL",
  "IN_ESCROW",
  "DELIVERED",
  "DISPUTED",
  "WITHHELD",
  "RELEASED",
  "REFUNDED",
];

function statusBadgeStyle(status: OrderStatus) {
  switch (status) {
    case "IN_ESCROW":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "DELIVERED":
      return "bg-sky-50 text-sky-800 border-sky-200";
    case "DISPUTED":
      return "bg-rose-50 text-rose-800 border-rose-200";
    case "WITHHELD":
      return "bg-orange-50 text-orange-800 border-orange-200";
    case "RELEASED":
      return "bg-emerald-50 text-emerald-800 border-emerald-200";
    case "REFUNDED":
      return "bg-slate-100 text-slate-700 border-slate-300";
    default:
      return "bg-gray-100 text-gray-700 border-gray-200";
  }
}

function formatDateLabel(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString();
}

const BuyerFeedbackBox: React.FC<{
  order: IOrder;
  token: string;
  onUpdated: () => void;
}> = ({ order, token, onUpdated }) => {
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
        title: "Complaint Required",
        description:
          "Please describe the issue in the complaint box (minimum 10 characters).",
        variant: "destructive",
      });
      return;
    }
    feedbackMutation.mutate();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-4 rounded-xl border border-sky-200 bg-sky-50/50 p-4 space-y-4"
    >
      <div>
        <h4 className="text-sm font-semibold text-gray-900">
          Confirm Delivery & Satisfaction
        </h4>
        <p className="text-xs text-gray-600 mt-0.5">
          Confirming received and satisfied immediately releases escrow funds to
          the vendor. Reporting an issue opens a dispute for admin review.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-gray-700">
            Have you received this item?
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setReceived(true)}
              className={`flex-1 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                received
                  ? "border-emerald-600 bg-emerald-600 text-white"
                  : "border-gray-200 bg-white text-gray-700"
              }`}
            >
              Received
            </button>
            <button
              type="button"
              onClick={() => {
                setReceived(false);
                setSatisfied(false);
              }}
              className={`flex-1 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                !received
                  ? "border-rose-600 bg-rose-600 text-white"
                  : "border-gray-200 bg-white text-gray-700"
              }`}
            >
              Not Received
            </button>
          </div>
        </div>

        {received && (
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-gray-700">
              Are you satisfied with it?
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSatisfied(true)}
                className={`flex-1 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                  satisfied
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : "border-gray-200 bg-white text-gray-700"
                }`}
              >
                Satisfied
              </button>
              <button
                type="button"
                onClick={() => setSatisfied(false)}
                className={`flex-1 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                  !satisfied
                    ? "border-rose-600 bg-rose-600 text-white"
                    : "border-gray-200 bg-white text-gray-700"
                }`}
              >
                Unsatisfied
              </button>
            </div>
          </div>
        )}
      </div>

      {needsComplaint && (
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-rose-800">
            Complaint Box (minimum 10 characters)
          </label>
          <textarea
            rows={3}
            value={complaint}
            onChange={(e) => setComplaint(e.target.value)}
            placeholder="Describe why the order was not received or why you are unsatisfied..."
            className="w-full rounded-lg border border-rose-200 bg-white p-3 text-sm text-gray-900 focus:border-rose-500 focus:outline-none"
          />
        </div>
      )}

      <div className="flex justify-end">
        <CustomButton
          type="submit"
          variant={needsComplaint ? "destructive" : "primary"}
          loading={feedbackMutation.isPending}
          className="w-auto px-5"
        >
          {needsComplaint ? "Submit Complaint & Dispute" : "Confirm & Release Funds"}
        </CustomButton>
      </div>
    </form>
  );
};

const EscrowOrdersManager: React.FC<Props> = ({ mode, title, subtitle }) => {
  const { token } = useUser();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<"ALL" | OrderStatus>("ALL");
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

  const orders: IOrder[] = data?.data?.data || [];

  const invalidateOrders = () => {
    queryClient.invalidateQueries({ queryKey: ["escrow-orders"] });
    refetch();
  };

  const deliverMutation = useMutation({
    mutationFn: (orderId: string) => markOrderDelivered(token || "", orderId),
    onSuccess: () => {
      toast({
        title: "Marked as Delivered",
        description:
          "Buyer feedback window (3 days) has started for this order.",
        variant: "success",
      });
      invalidateOrders();
    },
    onError: (err) => {
      toast({
        title: "Update Failed",
        description:
          extractServerErrorMessage(err) || "Could not mark order delivered.",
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
        title: "Escrow Updated",
        description: res?.message || "Order resolution updated.",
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
      ? "Escrow Orders & Dispute Resolution"
      : mode === "vendor"
      ? "Vendor Escrow Orders & Deliveries"
      : "My Escrow Orders & Delivery Feedback";

  const defaultSubtitle =
    mode === "admin"
      ? "Review buyer complaints, delivery windows, and decide whether to pay vendors, withhold payouts, or refund buyers."
      : mode === "vendor"
      ? "View buyer contact & delivery details for paid orders, mark deliveries complete, and track escrow payouts (90% of listed price)."
      : "Track escrow protection on your property and product orders, confirm delivery, or submit complaints.";

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              {title || defaultHeading}
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              {subtitle || defaultSubtitle}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-semibold text-primary self-start">
            <ShieldCheck className="h-4 w-4" />
            <span>Escrow Protected ({orders.length})</span>
          </span>
        </div>

        {mode === "admin" && (
          <div className="mt-5 flex flex-wrap gap-2 border-t border-gray-100 pt-4">
            {ADMIN_STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  statusFilter === tab
                    ? "bg-primary text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {tab.replace("_", " ")}
              </button>
            ))}
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
          Loading escrow orders...
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          title="No escrow orders found"
          message={
            mode === "vendor"
              ? "Orders placed by buyers on your listings will appear here with buyer delivery details."
              : "No escrow orders match the current view."
          }
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const currency = order.currency || "NGN";
            const canBuyerFeedback =
              mode === "buyer" &&
              (order.status === "IN_ESCROW" || order.status === "DELIVERED");
            const canVendorDeliver =
              mode === "vendor" && order.status === "IN_ESCROW";
            const canAdminDecide =
              mode === "admin" &&
              order.status !== "RELEASED" &&
              order.status !== "REFUNDED";

            return (
              <div
                key={order.id}
                className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6 shadow-xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-gray-100 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-gray-700">
                        {order.itemType}
                      </span>
                      <span
                        className={`rounded-md border px-2.5 py-0.5 text-[11px] font-semibold uppercase ${statusBadgeStyle(
                          order.status
                        )}`}
                      >
                        {order.status.replace("_", " ")}
                      </span>
                      <span className="font-mono text-xs text-gray-400">
                        Ref: {order.paymentReference}
                      </span>
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-gray-900 mt-1.5">
                      {order.itemTitle || `Order ${order.id.slice(0, 8)}`}
                    </h3>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-xs text-gray-500">Total Paid (incl. 7.5% VAT)</p>
                    <p className="text-lg font-bold text-primary">
                      {formatPrice(order.total, currency)}
                    </p>
                  </div>
                </div>

                {/* Money Flow Summary */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 rounded-xl bg-gray-50 border border-gray-100 p-3.5 text-xs">
                  <div>
                    <span className="text-gray-500 block">Listed Price</span>
                    <span className="font-semibold text-gray-900">
                      {formatPrice(order.price, currency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">VAT (7.5%)</span>
                    <span className="font-semibold text-gray-900">
                      {formatPrice(order.vat, currency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Prosec Fee (10%)</span>
                    <span className="font-semibold text-gray-900">
                      {formatPrice(order.platformFee, currency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Vendor Payout (90%)</span>
                    <span className="font-semibold text-emerald-700">
                      {formatPrice(order.vendorAmount, currency)}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Affiliate (2.5%)</span>
                    <span className="font-semibold text-indigo-700">
                      {formatPrice(order.affiliateAmount, currency)}
                    </span>
                  </div>
                </div>

                {/* Delivery & Contact Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {(mode === "vendor" || mode === "admin") && (
                    <div className="rounded-xl border border-gray-200/80 p-3.5 space-y-1.5">
                      <p className="font-semibold text-gray-900 flex items-center gap-1.5">
                        <UserCheck className="h-4 w-4 text-primary" />
                        <span>Buyer Delivery Details</span>
                      </p>
                      <p className="text-gray-700">
                        <strong>Name:</strong>{" "}
                        {order.buyerName || order.buyer?.fullName || "—"}
                      </p>
                      <p className="text-gray-700">
                        <strong>Email:</strong>{" "}
                        {order.buyerEmail || order.buyer?.email || "—"}
                      </p>
                      <p className="text-gray-700">
                        <strong>Phone:</strong> {order.buyerPhone || "—"}
                      </p>
                      <p className="text-gray-700 flex items-start gap-1">
                        <MapPin className="h-3.5 w-3.5 text-gray-400 shrink-0 mt-0.5" />
                        <span>
                          <strong>Delivery Address:</strong>{" "}
                          {order.deliveryAddress || "Not provided"}
                        </span>
                      </p>
                    </div>
                  )}

                  <div className="rounded-xl border border-gray-200/80 p-3.5 space-y-1.5">
                    <p className="font-semibold text-gray-900 flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-amber-600" />
                      <span>Escrow Timeline</span>
                    </p>
                    {mode === "admin" && order.vendor && (
                      <p className="text-gray-700">
                        <strong>Vendor:</strong>{" "}
                        {order.vendor.fullName || order.vendor.email} (
                        {order.vendor.email})
                      </p>
                    )}
                    <p className="text-gray-700">
                      <strong>Delivery Deadline (7 days):</strong>{" "}
                      {formatDateLabel(order.deliveryDeadline)}
                    </p>
                    <p className="text-gray-700">
                      <strong>Delivered At:</strong>{" "}
                      {formatDateLabel(order.deliveredAt)}
                    </p>
                    <p className="text-gray-700">
                      <strong>Feedback Auto-Release (3 days):</strong>{" "}
                      {formatDateLabel(order.autoReleaseAt)}
                    </p>
                  </div>
                </div>

                {/* Buyer Feedback / Complaint Summary */}
                {(order.buyerReceived !== null &&
                  order.buyerReceived !== undefined) ||
                order.complaint ? (
                  <div className="rounded-xl border border-rose-200/80 bg-rose-50/40 p-3.5 text-xs space-y-1">
                    <p className="font-semibold text-gray-900 flex items-center gap-1.5">
                      <AlertTriangle className="h-4 w-4 text-rose-600" />
                      <span>Buyer Feedback</span>
                    </p>
                    <p className="text-gray-700">
                      <strong>Received:</strong>{" "}
                      {order.buyerReceived ? "Yes" : "No"} •{" "}
                      <strong>Satisfied:</strong>{" "}
                      {order.buyerSatisfied === null ||
                      order.buyerSatisfied === undefined
                        ? "N/A"
                        : order.buyerSatisfied
                        ? "Yes"
                        : "No"}
                    </p>
                    {order.complaint && (
                      <p className="text-rose-800">
                        <strong>Complaint:</strong> {order.complaint}
                      </p>
                    )}
                  </div>
                ) : null}

                {order.resolution && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                    <strong>Resolution:</strong> {order.resolution}{" "}
                    {order.resolutionNote ? `— ${order.resolutionNote}` : ""} (
                    {formatDateLabel(order.resolvedAt)})
                  </div>
                )}

                {/* Vendor Delivery Action */}
                {canVendorDeliver && (
                  <div className="flex justify-end pt-2">
                    <CustomButton
                      type="button"
                      onClick={() => deliverMutation.mutate(order.id)}
                      loading={deliverMutation.isPending}
                      className="w-auto inline-flex items-center gap-2 px-5"
                    >
                      <PackageCheck className="h-4 w-4" />
                      <span>Mark as Delivered</span>
                    </CustomButton>
                  </div>
                )}

                {/* Buyer Feedback Form */}
                {canBuyerFeedback && token && (
                  <BuyerFeedbackBox
                    order={order}
                    token={token}
                    onUpdated={invalidateOrders}
                  />
                )}

                {/* Admin Decision Controls */}
                {canAdminDecide && (
                  <div className="border-t border-gray-100 pt-4 space-y-3">
                    <input
                      type="text"
                      value={adminNotes[order.id] || ""}
                      onChange={(e) =>
                        setAdminNotes((prev) => ({
                          ...prev,
                          [order.id]: e.target.value,
                        }))
                      }
                      placeholder="Optional admin resolution note..."
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-xs text-gray-800 focus:border-primary focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-2.5 justify-end">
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
                        className="w-auto inline-flex items-center gap-1.5 px-4 text-xs"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Pay Vendor</span>
                      </CustomButton>
                      <CustomButton
                        type="button"
                        variant="outline"
                        loading={adminActionMutation.isPending}
                        onClick={() =>
                          adminActionMutation.mutate({
                            action: "withhold",
                            orderId: order.id,
                            note: adminNotes[order.id],
                          })
                        }
                        className="w-auto inline-flex items-center gap-1.5 px-4 text-xs border-amber-300 text-amber-800 hover:bg-amber-50"
                      >
                        <Clock className="h-4 w-4" />
                        <span>Don&apos;t Pay Vendor</span>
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
                        className="w-auto inline-flex items-center gap-1.5 px-4 text-xs"
                      >
                        <XCircle className="h-4 w-4" />
                        <span>Refund Buyer</span>
                      </CustomButton>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default EscrowOrdersManager;
