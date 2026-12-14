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

  const unverifiedInvoicesCount = invoices.filter((i) => !i.isVerified).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <TopHeading title="Affiliate Payouts & Invoices" />
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Disburse or refund pending affiliate wallet withdrawals and verify manual bank transfer invoices.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1 shadow-2xs self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab("withdrawals")}
            className={cn(
              "px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium cursor-pointer transition-colors",
              activeTab === "withdrawals"
                ? "bg-primary text-white"
                : "text-gray-600 hover:text-gray-900"
            )}
          >
            Withdrawals ({withdrawalStats.pendingCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("invoices")}
            className={cn(
              "px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium cursor-pointer transition-colors",
              activeTab === "invoices"
                ? "bg-primary text-white"
                : "text-gray-600 hover:text-gray-900"
            )}
          >
            Invoices ({unverifiedInvoicesCount})
          </button>
        </div>
      </div>

      <StatsWrapper>
        <Stat
          title="Pending Payouts"
          value={formatPrice(withdrawalStats.pendingAmount)}
          subtitle={`${withdrawalStats.pendingCount} awaiting transfer`}
          active={activeTab === "withdrawals"}
          onClick={() => setActiveTab("withdrawals")}
        />
        <Stat
          title="Completed Payouts"
          value={formatPrice(withdrawalStats.paidAmount)}
          subtitle={`${withdrawalStats.paidCount} paid withdrawals`}
        />
        <Stat
          title="Refunded"
          value={String(withdrawalStats.rejectedCount)}
          subtitle="Returned to affiliate wallets"
        />
        <Stat
          title="Unverified Invoices"
          value={String(unverifiedInvoicesCount)}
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
          <div className="rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50/80 text-[11px] font-medium uppercase tracking-wider text-gray-500">
                    <th className="py-3 px-4">Reference</th>
                    <th className="py-3 px-4">Affiliate</th>
                    <th className="py-3 px-4">Destination Account</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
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

                    const isSuccess = item.status === "SUCCESS";
                    const isPendingStatus = item.status === "PENDING";

                    return (
                      <tr key={item.id} className="hover:bg-gray-50/60 align-top">
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <p className="font-mono text-xs font-medium text-gray-900">
                            {item.reference}
                          </p>
                          <p className="text-[11px] text-gray-400 mt-0.5">
                            {item.createdAt ? formatDate(item.createdAt) : "N/A"}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 max-w-[200px]">
                          <p className="font-medium text-gray-900 truncate">
                            {item.user?.fullName || item.user?.email || "N/A"}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {item.user?.email}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="text-xs font-medium text-gray-900">
                            {bankName} ·{" "}
                            <span className="font-mono">{acctNo}</span>
                          </p>
                          <p className="text-[11px] text-gray-500">
                            {acctName}
                          </p>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-700">
                            <span
                              className={cn(
                                "h-1.5 w-1.5 rounded-full",
                                isSuccess
                                  ? "bg-emerald-500"
                                  : isPendingStatus
                                    ? "bg-amber-500"
                                    : "bg-red-500"
                              )}
                            />
                            {isSuccess
                              ? "Paid"
                              : isPendingStatus
                                ? "Pending"
                                : "Refunded"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-semibold text-gray-900 tabular-nums whitespace-nowrap">
                          {formatPrice(item.amount, item.currency || "NGN")}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {isPendingStatus ? (
                            <div className="inline-flex flex-wrap items-center justify-end gap-2">
                              <Input
                                type="text"
                                placeholder="Transfer ref..."
                                value={transferRefs[item.id] || ""}
                                onChange={(e) =>
                                  setTransferRefs({
                                    ...transferRefs,
                                    [item.id]: e.target.value,
                                  })
                                }
                                className="h-8 rounded-lg border border-gray-300 px-2.5 text-xs w-36"
                              />
                              <button
                                type="button"
                                disabled={isPending}
                                onClick={() => handleApproveWithdrawal(item)}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2.5 h-8 text-xs font-medium text-white cursor-pointer disabled:opacity-50"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Mark Paid
                              </button>
                              <button
                                type="button"
                                disabled={isPending}
                                onClick={() => handleRejectWithdrawal(item)}
                                className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 px-2.5 h-8 text-xs font-medium text-red-700 cursor-pointer disabled:opacity-50"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Refund
                              </button>
                            </div>
                          ) : (
                            <div className="text-xs text-gray-500">
                              {item.payoutDetails?.transferReference ? (
                                <span className="font-mono">
                                  Ref: {item.payoutDetails.transferReference}
                                </span>
                              ) : item.payoutDetails?.note ? (
                                <span>{item.payoutDetails.note}</span>
                              ) : (
                                <span>—</span>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : invoices.length === 0 ? (
        <EmptyState
          title="No transfer invoices found"
          message="Manual bank transfer invoices generated by subscribers will appear here."
        />
      ) : (
        <div className="rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/80 text-[11px] font-medium uppercase tracking-wider text-gray-500">
                  <th className="py-3 px-4">Invoice</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Created</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4">Proof</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {invoices.map((inv) => {
                  const hasProof = Boolean(
                    inv.parsedMeta?.proofUrl &&
                      inv.parsedMeta.proofUrl.startsWith("http")
                  );
                  return (
                    <tr key={inv.id} className="hover:bg-gray-50/60">
                      <td className="py-3.5 px-4 font-mono text-xs font-medium text-gray-900 whitespace-nowrap">
                        #{inv.paymentId}
                      </td>
                      <td className="py-3.5 px-4 max-w-[210px]">
                        <p className="font-medium text-gray-900 truncate">
                          {inv.user?.fullName || inv.user?.email || "N/A"}
                        </p>
                        {inv.user?.email && (
                          <p className="text-xs text-gray-500 truncate">
                            {inv.user.email}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-gray-500 whitespace-nowrap">
                        {inv.createdAt ? formatDate(inv.createdAt) : "N/A"}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-gray-500 whitespace-nowrap">
                        {inv.dueDate ? formatDate(inv.dueDate) : "N/A"}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {hasProof ? (
                          <a
                            href={inv.parsedMeta!.proofUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                          >
                            View proof <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-xs text-gray-400">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-700">
                          <span
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              inv.isVerified
                                ? "bg-emerald-500"
                                : inv.parsedMeta?.proofUrl
                                  ? "bg-primary"
                                  : "bg-amber-500"
                            )}
                          />
                          {inv.isVerified
                            ? "Verified"
                            : inv.parsedMeta?.proofUrl
                              ? "Proof Uploaded"
                              : "Awaiting Transfer"}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-gray-900 tabular-nums whitespace-nowrap">
                        {formatPrice(inv.amount)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {!inv.isVerified ? (
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleApproveInvoice(inv)}
                            className="inline-flex items-center gap-1 rounded-lg bg-primary hover:bg-blue400 px-3 h-8 text-xs font-medium text-white cursor-pointer disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Verify
                          </button>
                        ) : (
                          <span className="text-xs text-gray-400">Done</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
