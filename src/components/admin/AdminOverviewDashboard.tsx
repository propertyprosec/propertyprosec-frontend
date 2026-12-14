"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { IAdminOverviewData } from "@/interface/admin";
import { formatPrice } from "@/lib/payment";
import { formatDate } from "@/lib/date";
import { cn } from "@/lib/utils";
import { startCase } from "lodash";
import { ChevronDown, ChevronRight, ChevronUp } from "lucide-react";

interface Props {
  data: IAdminOverviewData;
}

function formatCompactNaira(amount: number): string {
  if (!amount || amount <= 0) return "₦0";
  if (amount >= 1_000_000_000) {
    return `₦${(amount / 1_000_000_000).toFixed(1).replace(/\.0$/, "")}B`;
  }
  if (amount >= 1_000_000) {
    return `₦${(amount / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (amount >= 1_000) {
    return `₦${Math.round(amount / 1_000)}K`;
  }
  return `₦${Math.round(amount)}`;
}

const ROLE_COLORS = [
  "bg-primary",
  "bg-sky-400",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-indigo-500",
  "bg-slate-400",
];

function formatAuditAction(action: string): string {
  if (!action) return "System activity";
  const cleaned = action.replace(/[._]/g, " ").toLowerCase();
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

export default function AdminOverviewDashboard({ data }: Props) {
  const {
    kpis,
    needsAttention,
    monthlyTrends,
    recentTransactions,
    recentAuditLogs,
  } = data;

  const [showClearQueues, setShowClearQueues] = useState(false);

  const maxRevenue = Math.max(
    1,
    ...monthlyTrends.map((t) => Number(t.revenue || 0))
  );

  const periodTotals = useMemo(() => {
    return monthlyTrends.reduce(
      (acc, item) => ({
        revenue: acc.revenue + Number(item.revenue || 0),
        signups: acc.signups + Number(item.signups || 0),
      }),
      { revenue: 0, signups: 0 }
    );
  }, [monthlyTrends]);

  const roleBreakdown = useMemo(() => {
    const entries = Object.entries(kpis.users.byRole || {}).sort(
      (a, b) => b[1] - a[1]
    );
    const total = Math.max(1, kpis.users.total || 0);
    return entries.map(([role, count], idx) => ({
      role,
      count,
      pct: kpis.users.total > 0 ? Math.round((count / total) * 100) : 0,
      colorClass: ROLE_COLORS[idx % ROLE_COLORS.length],
    }));
  }, [kpis.users.byRole, kpis.users.total]);

  const { activeQueues, clearQueues } = useMemo(() => {
    const allQueues = [
      {
        label: "Disputed Escrow Orders",
        count: needsAttention.disputedOrders,
        subtitle: "Buyer complaints needing resolution",
        href: "/admin/orders?status=DISPUTED",
        urgent: true,
        priority: 1,
      },
      {
        label: "Pending Properties",
        count: needsAttention.pendingProperties,
        subtitle: "Awaiting listing moderation",
        href: "/admin/properties?status=pending",
        urgent: false,
        priority: 2,
      },
      {
        label: "Pending Products",
        count: needsAttention.pendingProducts,
        subtitle: "Marketplace uploads to review",
        href: "/admin/products?status=pending",
        urgent: false,
        priority: 3,
      },
      {
        label: "Pending Co-Investments",
        count: needsAttention.pendingCoInvestments ?? kpis.loansAndInvestments.pendingCoInvestments ?? 0,
        subtitle: "Offerings awaiting title verification",
        href: "/admin/co-investments",
        urgent: false,
        priority: 4,
      },
      {
        label: "Affiliate Payout Requests",
        count: needsAttention.pendingWithdrawals,
        subtitle:
          needsAttention.pendingWithdrawalAmount > 0
            ? `${formatPrice(needsAttention.pendingWithdrawalAmount)} awaiting transfer`
            : "Wallet withdrawals awaiting transfer",
        href: "/admin/payouts",
        urgent: false,
        priority: 5,
      },
      {
        label: "Loan Applications",
        count: needsAttention.pendingLoans,
        subtitle: "Pending approval or disbursement",
        href: "/admin/loans",
        urgent: false,
        priority: 6,
      },
      {
        label: "Pending Inspections",
        count: needsAttention.pendingInspections,
        subtitle: "Paid bookings awaiting inspection",
        href: "/admin/inspections",
        urgent: false,
        priority: 7,
      },
      {
        label: "Buyer Verifications",
        count: needsAttention.pendingBuyerApprovals,
        subtitle: "Buyers awaiting account approval",
        href: "/admin/users?role=buyer",
        urgent: false,
        priority: 8,
      },
      {
        label: "Invoice Transfer Proofs",
        count: needsAttention.pendingInvoices,
        subtitle: `${needsAttention.totalUnverifiedInvoices} unverified invoices`,
        href: "/admin/payouts?tab=invoices",
        urgent: false,
        priority: 9,
      },
    ];

    const active = allQueues
      .filter((q) => q.count > 0)
      .sort((a, b) => a.priority - b.priority);
    const clear = allQueues.filter((q) => q.count === 0);

    return { activeQueues: active, clearQueues: clear };
  }, [needsAttention, kpis.loansAndInvestments.pendingCoInvestments]);

  const primaryMetrics = [
    {
      label: "30-Day Verified Volume",
      value: formatPrice(kpis.financials.volumeLast30Days),
      meta: `All-time: ${formatPrice(kpis.financials.totalVerifiedVolume)}`,
    },
    {
      label: "Escrow Funds Held",
      value: formatPrice(kpis.financials.escrowHeldAmount),
      meta: `${kpis.financials.activeEscrowOrders} active orders · Net ${formatPrice(kpis.financials.escrowNetPlatformRevenue)}`,
    },
    {
      label: "Registered Users",
      value: kpis.users.total.toLocaleString(),
      meta: `+${kpis.users.newLast30Days} in 30d · ${kpis.users.activeSubscribers} active plans`,
    },
    {
      label: "Published Catalog",
      value: (
        kpis.listings.publishedProperties + kpis.listings.publishedProducts
      ).toLocaleString(),
      meta: `${kpis.listings.publishedProperties} properties · ${kpis.listings.publishedProducts} products`,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Quiet Unboxed Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
            Overview
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {data.currentAdmin?.adminRole
              ? `${startCase(data.currentAdmin.adminRole)} · `
              : ""}
            Platform activity, escrow balances, and operational review queues
            {data.generatedAt ? ` · Updated ${formatDate(data.generatedAt)}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/settings"
            className="inline-flex items-center rounded-lg border border-gray-200 bg-white hover:bg-gray-50 px-3.5 py-2 text-xs sm:text-sm font-medium text-gray-700 shadow-2xs transition-colors"
          >
            Platform Settings
          </Link>
          <Link
            href="/admin/subscriptions?view=plans"
            className="inline-flex items-center rounded-lg bg-primary hover:bg-blue400 px-3.5 py-2 text-xs sm:text-sm font-medium text-white shadow-2xs transition-colors"
          >
            Subscription Plans
          </Link>
        </div>
      </header>

      {/* Band 1: Unified KPI Ledger Strip */}
      <section className="rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-gray-100">
          {primaryMetrics.map((metric) => (
            <div key={metric.label} className="p-5">
              <p className="text-xs font-medium text-gray-500">
                {metric.label}
              </p>
              <p className="mt-1.5 text-2xl font-semibold tracking-tight text-gray-900 tabular-nums">
                {metric.value}
              </p>
              <p className="mt-1 text-xs text-gray-500">{metric.meta}</p>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-3 border-t border-gray-100 bg-gray-50/70 px-5 py-3.5 text-xs">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-gray-500">Subscriptions</span>
            <span className="font-semibold text-gray-900 tabular-nums">
              {formatPrice(kpis.financials.subscriptionRevenue)}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-gray-500">Inspections</span>
            <span className="font-semibold text-gray-900 tabular-nums">
              {formatPrice(kpis.financials.inspectionRevenue)}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-gray-500">Active Loans</span>
            <span className="font-semibold text-gray-900 tabular-nums">
              {kpis.loansAndInvestments.activeDisbursedLoans}
              {kpis.loansAndInvestments.overdueLoans > 0 && (
                <span className="ml-1.5 font-medium text-red-600">
                  ({kpis.loansAndInvestments.overdueLoans} overdue)
                </span>
              )}
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-gray-500">Co-Invest Capital</span>
            <span className="font-semibold text-gray-900 tabular-nums">
              {formatPrice(kpis.loansAndInvestments.coInvestmentRaised)}
            </span>
          </div>
        </div>
      </section>

      {/* Band 2: Revenue & Account Mix | Priority Review Inbox */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: 6-Month Volume + Account Distribution */}
        <section className="lg:col-span-7 rounded-xl border border-gray-200 bg-white p-6 shadow-xs space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-gray-900">
                Transaction Volume & Signups
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Last 6 months of verified payment volume
              </p>
            </div>
            <div className="flex items-center gap-5 text-right">
              <div>
                <p className="text-[11px] text-gray-500">6-mo Volume</p>
                <p className="text-sm font-semibold text-gray-900 tabular-nums">
                  {formatPrice(periodTotals.revenue)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-gray-500">New Accounts</p>
                <p className="text-sm font-semibold text-gray-900 tabular-nums">
                  +{periodTotals.signups.toLocaleString()}
                </p>
              </div>
            </div>
          </div>

          <div className="relative pt-4">
            {/* Subtle horizontal guide lines */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-4 bottom-10 flex flex-col justify-between"
            >
              <div className="border-b border-dashed border-gray-100" />
              <div className="border-b border-dashed border-gray-100" />
              <div className="border-b border-gray-100" />
            </div>

            <div className="relative grid grid-cols-6 gap-3 items-end h-44">
              {monthlyTrends.map((item) => {
                const rev = Number(item.revenue || 0);
                const heightPct =
                  rev > 0 ? Math.max(6, Math.round((rev / maxRevenue) * 100)) : 3;
                return (
                  <div
                    key={item.month}
                    className="group flex flex-col items-center justify-end h-full gap-2"
                    title={`${item.label}: ${formatPrice(rev)} (${item.signups} signups)`}
                  >
                    <span className="text-[11px] font-medium text-gray-500 tabular-nums">
                      {formatCompactNaira(rev)}
                    </span>
                    <div className="w-full max-w-[42px] h-28 flex items-end">
                      <div
                        className={cn(
                          "w-full rounded-t-md transition-colors",
                          rev > 0
                            ? "bg-primary/85 group-hover:bg-primary"
                            : "bg-gray-200"
                        )}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <div className="text-center leading-tight">
                      <p className="text-xs font-medium text-gray-700">
                        {item.label.split(" ")[0]}
                      </p>
                      <p className="text-[11px] text-gray-400 tabular-nums">
                        +{item.signups}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Account Mix Bar */}
          {roleBreakdown.length > 0 && (
            <div className="pt-5 border-t border-gray-100 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-medium text-gray-500">
                  Account Distribution
                </h3>
                <Link
                  href="/admin/users"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Manage users
                </Link>
              </div>

              <div className="flex h-2 w-full overflow-hidden rounded-full bg-gray-100">
                {roleBreakdown.map((item) => (
                  <div
                    key={item.role}
                    className={cn("h-full transition-all", item.colorClass)}
                    style={{ width: `${Math.max(2, item.pct)}%` }}
                    title={`${startCase(item.role)}: ${item.count} (${item.pct}%)`}
                  />
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                {roleBreakdown.map((item) => (
                  <Link
                    key={item.role}
                    href={`/admin/users?role=${item.role}`}
                    className="inline-flex items-center gap-1.5 text-gray-600 hover:text-gray-900"
                  >
                    <span
                      className={cn("h-2 w-2 rounded-full shrink-0", item.colorClass)}
                    />
                    <span>{startCase(item.role)}</span>
                    <span className="font-medium text-gray-900 tabular-nums">
                      {item.count}
                    </span>
                    <span className="text-gray-400 tabular-nums">
                      ({item.pct}%)
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right: Priority Review Inbox */}
        <section className="lg:col-span-5 rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <div>
              <h2 className="text-base font-semibold text-gray-900">
                Review Queue
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Items awaiting moderation or approval
              </p>
            </div>
            <span
              className={cn(
                "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums",
                needsAttention.totalActionItems > 0
                  ? "bg-amber-50 text-amber-800 border border-amber-200"
                  : "bg-emerald-50 text-emerald-700 border border-emerald-200"
              )}
            >
              {needsAttention.totalActionItems > 0
                ? `${needsAttention.totalActionItems} open`
                : "All clear"}
            </span>
          </div>

          {activeQueues.length === 0 ? (
            <div className="px-5 py-8 text-center">
              <p className="text-sm font-medium text-gray-900">
                No pending items
              </p>
              <p className="text-xs text-gray-500 mt-1">
                All moderation, payout, and verification queues are up to date.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {activeQueues.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className="group flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-gray-50/80 transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={cn(
                        "mt-1.5 h-2 w-2 rounded-full shrink-0",
                        item.urgent ? "bg-red-500" : "bg-amber-500"
                      )}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 group-hover:text-primary transition-colors truncate">
                        {item.label}
                      </p>
                      <p className="text-xs text-gray-500 truncate">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={cn(
                        "inline-flex items-center justify-center min-w-[26px] h-6 px-2 rounded-full text-xs font-semibold tabular-nums",
                        item.urgent
                          ? "bg-red-50 text-red-700"
                          : "bg-gray-100 text-gray-800"
                      )}
                    >
                      {item.count}
                    </span>
                    <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-gray-600 transition-colors" />
                  </div>
                </Link>
              ))}
            </div>
          )}

          {clearQueues.length > 0 && (
            <div className="border-t border-gray-100 bg-gray-50/60">
              <button
                type="button"
                onClick={() => setShowClearQueues((prev) => !prev)}
                className="w-full flex items-center justify-between px-5 py-2.5 text-xs font-medium text-gray-500 hover:text-gray-800 transition-colors cursor-pointer"
              >
                <span>
                  {clearQueues.length}{" "}
                  {clearQueues.length === 1 ? "queue" : "queues"} clear
                </span>
                {showClearQueues ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              {showClearQueues && (
                <div className="divide-y divide-gray-100 border-t border-gray-100 bg-white">
                  {clearQueues.map((item) => (
                    <Link
                      key={item.label}
                      href={item.href}
                      className="flex items-center justify-between px-5 py-2.5 text-xs text-gray-500 hover:bg-gray-50 hover:text-gray-800 transition-colors"
                    >
                      <span>{item.label}</span>
                      <span className="tabular-nums text-gray-400">0</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Band 3: Recent Transactions Table | Recent Admin Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-900">
              Recent Transactions
            </h2>
          </div>

          {recentTransactions.length === 0 ? (
            <p className="text-sm text-gray-500 py-10 text-center">
              No transactions recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50/70 text-[11px] font-medium uppercase tracking-wider text-gray-500">
                    <th className="py-2.5 px-5">Transaction</th>
                    <th className="py-2.5 px-3 hidden sm:table-cell">Customer</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {recentTransactions.map((tx) => {
                    const isSuccess = tx.status === "SUCCESS";
                    const isPending = tx.status === "PENDING";
                    return (
                      <tr key={tx.id} className="hover:bg-gray-50/60">
                        <td className="py-3 px-5 max-w-[220px]">
                          <p className="font-medium text-gray-900 truncate">
                            {tx.narration ||
                              startCase(tx.transactionType || tx.type)}
                          </p>
                          <p className="text-xs text-gray-400 truncate sm:hidden">
                            {tx.user?.fullName || tx.user?.email || tx.reference}
                          </p>
                          <p className="text-[11px] text-gray-400">
                            {tx.createdAt ? formatDate(tx.createdAt) : ""}
                          </p>
                        </td>
                        <td className="py-3 px-3 text-xs text-gray-600 hidden sm:table-cell max-w-[160px] truncate">
                          {tx.user?.fullName || tx.user?.email || tx.reference}
                        </td>
                        <td className="py-3 px-3">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-700">
                            <span
                              className={cn(
                                "h-1.5 w-1.5 rounded-full",
                                isSuccess
                                  ? "bg-emerald-500"
                                  : isPending
                                    ? "bg-amber-500"
                                    : "bg-gray-400"
                              )}
                            />
                            {startCase(String(tx.status || "").toLowerCase())}
                          </span>
                        </td>
                        <td className="py-3 px-5 text-right font-semibold text-gray-900 tabular-nums whitespace-nowrap">
                          {formatPrice(tx.actualAmount || tx.amount || 0)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="lg:col-span-5 rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-base font-semibold text-gray-900">
              Admin Activity
            </h2>
            <Link
              href="/admin/audit-logs"
              className="text-xs font-medium text-primary hover:underline"
            >
              View audit log
            </Link>
          </div>

          {recentAuditLogs.length === 0 ? (
            <p className="text-sm text-gray-500 py-10 text-center">
              Configuration and moderation actions will appear here.
            </p>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentAuditLogs.map((log) => (
                <div key={log.id} className="px-5 py-3.5 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-gray-900">
                      {formatAuditAction(log.action)}
                    </span>
                    <span className="text-[11px] text-gray-400 tabular-nums shrink-0">
                      {log.createdAt ? formatDate(log.createdAt) : ""}
                    </span>
                  </div>
                  <p className="text-xs text-gray-600 line-clamp-2">
                    {log.summary || `${log.entityType || "Record"} ${log.entityId || ""}`}
                  </p>
                  <p className="text-[11px] text-gray-400">
                    {log.admin?.fullName || log.adminEmail || "Admin"}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
