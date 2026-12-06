"use client";

import React, { useState, useTransition } from "react";
import {
  IAdminInvoiceItem,
  IAffiliateWithdrawalItem,
  IWithdrawalsResponse,
} from "@/interface/admin";
import {
  approveInvoiceAdminAction,
  approveWithdrawalAction,
  rejectWithdrawalAction,
} from "@/actions/admin-flexibility";
import { formatPrice } from "@/lib/payment";
import { formatDate } from "@/lib/date";
import { showToaster } from "@/lib/general";
import { Stat, StatsWrapper } from "../misc/Stat";
import TopHeading from "../misc/TopHeading";
import EmptyState from "../misc/Empty";
import { CheckCircle2, ExternalLink, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";

interface Props {
  withdrawals: IAffiliateWithdrawalItem[];
  withdrawalStats: IWithdrawalsResponse["statistics"];
  invoices: IAdminInvoiceItem[];
  initialTab?: "withdrawals" | "invoices";
}

export default function PayoutsAndInvoicesManager({
  withdrawals,
  withdrawalStats,
  invoices,
  initialTab = "withdrawals",
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<"withdrawals" | "invoices">(
    initialTab
  );
  const [transferRefs, setTransferRefs] = useState<Record<string, string>>({});

  const handleApproveWithdrawal = (item: IAffiliateWithdrawalItem) => {
    startTransition(async () => {
      const res: any = await approveWithdrawalAction(item.id, {
        transferReference: transferRefs[item.id] || undefined,
      });
      if (res?.success === false || res?.requestFail) {
        showToaster(res?.message || "Failed to approve payout", "destructive");
        return;
      }
      showToaster("Withdrawal marked as paid!", "success");
      router.refresh();
    });
  };

  const handleRejectWithdrawal = (item: IAffiliateWithdrawalItem) => {
    const note = window.prompt(
      "Reason for rejecting withdrawal (funds will be refunded to the affiliate's wallet):",
      "Bank account details could not be verified"
    );
    if (note === null) return;

    startTransition(async () => {
      const res: any = await rejectWithdrawalAction(item.id, { note });
      if (res?.success === false || res?.requestFail) {
        showToaster(res?.message || "Failed to reject withdrawal", "destructive");
        return;
      }
      showToaster("Withdrawal rejected & refunded to wallet", "success");
      router.refresh();
    });
  };

  const handleApproveInvoice = (inv: IAdminInvoiceItem) => {
    if (!window.confirm(`Verify bank transfer invoice #${inv.paymentId}?`)) {
      return;
    }
    startTransition(async () => {
      const res: any = await approveInvoiceAdminAction(inv.id);
      if (res?.success === false || res?.requestFail) {
        showToaster(res?.message || "Failed to approve invoice", "destructive");
        return;
      }
      showToaster("Invoice verified successfully!", "success");
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <TopHeading title="Affiliate Payouts & Bank Transfer Invoices" />
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Disburse or refund pending affiliate wallet withdrawals and verify manual bank transfer invoices.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setActiveTab("withdrawals")}
            className={cn(
              "px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer transition-colors",
              activeTab === "withdrawals"
                ? "bg-primary text-white"
                : "text-gray-600 hover:text-gray-900"
            )}
          >
            Affiliate Withdrawals ({withdrawalStats.pendingCount} Pending)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("invoices")}
            className={cn(
              "px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer transition-colors",
              activeTab === "invoices"
                ? "bg-primary text-white"
                : "text-gray-600 hover:text-gray-900"
            )}
          >
            Transfer Invoices ({invoices.filter((i) => !i.isVerified).length} Unverified)
          </button>
        </div>
      </div>

      <StatsWrapper>
        <Stat
          title="Pending Payouts"
          value={formatPrice(withdrawalStats.pendingAmount)}
          subtitle={`${withdrawalStats.pendingCount} request(s) awaiting transfer`}
          active={activeTab === "withdrawals"}
          onClick={() => setActiveTab("withdrawals")}
        />
        <Stat
          title="Completed Payouts"
          value={formatPrice(withdrawalStats.paidAmount)}
          subtitle={`${withdrawalStats.paidCount} paid withdrawal(s)`}
        />
        <Stat
          title="Rejected / Refunded"
          value={String(withdrawalStats.rejectedCount)}
          subtitle="Returned to affiliate wallets"
        />
        <Stat
          title="Unverified Invoices"
          value={String(invoices.filter((i) => !i.isVerified).length)}
          subtitle={`${invoices.filter((i) => !i.isVerified && i.parsedMeta?.proofUrl).length} with proof uploaded`}
          active={activeTab === "invoices"}
          onClick={() => setActiveTab("invoices")}
        />
      </StatsWrapper>

      {activeTab === "withdrawals" ? (
        withdrawals.length === 0 ? (
          <EmptyState
            title="No affiliate withdrawal requests"
            message="When affiliates request payouts from their commission wallets, they will appear here."
          />
        ) : (
          <div className="space-y-3">
            {withdrawals.map((item) => {
              const bankName =
                item.payoutDetails?.bankName || item.user?.bankName || "N/A";
              const acctNo =
                item.payoutDetails?.accountNumber ||
                item.user?.bankAccountNumber ||
                "N/A";
              const acctName =
                item.payoutDetails?.accountName ||
                item.user?.bankAccountName ||
                item.user?.fullName ||
                "N/A";

              return (
                <div
                  key={item.id}
                  className="bg-white border border-gray-200 rounded-2xl p-5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold text-gray-900">
                        {formatPrice(item.amount, item.currency || "NGN")}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase",
                          item.status === "SUCCESS"
                            ? "bg-emerald-50 text-emerald-700"
                            : item.status === "PENDING"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-red-50 text-red-700"
                        )}
                      >
                        {item.status}
                      </span>
                      <span className="text-xs font-mono text-gray-400">
                        {item.reference}
                      </span>
                    </div>

                    <p className="text-xs text-gray-700">
                      Affiliate:{" "}
                      <span className="font-semibold">
                        {item.user?.fullName || item.user?.email}
                      </span>{" "}
                      ({item.user?.email})
                    </p>
                    <p className="text-xs text-gray-600">
                      Destination Bank:{" "}
                      <span className="font-semibold">{bankName}</span> •{" "}
                      <span className="font-mono font-semibold">{acctNo}</span>{" "}
                      ({acctName})
                    </p>
                    <p className="text-[11px] text-gray-400">
                      Requested: {item.createdAt ? formatDate(item.createdAt) : "N/A"}
                    </p>
                  </div>

                  {item.status === "PENDING" ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <Input
                        type="text"
                        placeholder="Bank transfer ref (optional)"
                        value={transferRefs[item.id] || ""}
                        onChange={(e) =>
                          setTransferRefs({
                            ...transferRefs,
                            [item.id]: e.target.value,
                          })
                        }
                        className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs w-48"
                      />
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleApproveWithdrawal(item)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Mark Paid
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleRejectWithdrawal(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 px-3 py-2 text-xs font-semibold text-red-700 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject & Refund
                      </button>
                    </div>
                  ) : (
                    <div className="text-xs text-gray-500">
                      {item.payoutDetails?.transferReference && (
                        <p>Ref: {item.payoutDetails.transferReference}</p>
                      )}
                      {item.payoutDetails?.note && (
                        <p>Note: {item.payoutDetails.note}</p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      ) : invoices.length === 0 ? (
        <EmptyState
          title="No transfer invoices found"
          message="Manual bank transfer invoices generated by subscribers will appear here."
        />
      ) : (
        <div className="space-y-3">
          {invoices.map((inv) => (
            <div
              key={inv.id}
              className="bg-white border border-gray-200 rounded-2xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-bold text-gray-900">
                    {formatPrice(inv.amount)}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                      inv.isVerified
                        ? "bg-emerald-50 text-emerald-700"
                        : inv.parsedMeta?.proofUrl
                          ? "bg-blue-50 text-blue-700"
                          : "bg-amber-50 text-amber-700"
                    )}
                  >
                    {inv.isVerified
                      ? "Verified"
                      : inv.parsedMeta?.proofUrl
                        ? "Proof Uploaded"
                        : "Awaiting Transfer"}
                  </span>
                  <span className="text-xs font-mono text-gray-400">
                    #{inv.paymentId}
                  </span>
                </div>
                <p className="text-xs text-gray-700">
                  Customer: {inv.user?.fullName || inv.user?.email || "N/A"} (
                  {inv.user?.email})
                </p>
                <p className="text-[11px] text-gray-400">
                  Created: {inv.createdAt ? formatDate(inv.createdAt) : "N/A"} • Due:{" "}
                  {inv.dueDate ? formatDate(inv.dueDate) : "N/A"}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {inv.parsedMeta?.proofUrl &&
                  inv.parsedMeta.proofUrl.startsWith("http") && (
                    <a
                      href={inv.parsedMeta.proofUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                    >
                      View Proof <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                {!inv.isVerified && (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleApproveInvoice(inv)}
                    className="inline-flex items-center gap-1 rounded-lg bg-primary hover:bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Verify Invoice
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
