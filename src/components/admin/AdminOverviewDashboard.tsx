"use client";

import React from "react";
import Link from "next/link";
import { IAdminOverviewData } from "@/interface/admin";
import { formatPrice } from "@/lib/payment";
import { formatDate } from "@/lib/date";
import { Stat, StatsWrapper } from "@/components/misc/Stat";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  FileCheck2,
  FolderTree,
  HandCoins,
  History,
  Newspaper,
  Package,
  Settings,
  ShieldAlert,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { startCase } from "lodash";

interface Props {
  data: IAdminOverviewData;
}

export default function AdminOverviewDashboard({ data }: Props) {
  const { kpis, needsAttention, monthlyTrends, recentTransactions, recentAuditLogs } =
    data;

  const maxRevenue = Math.max(
    1,
    ...monthlyTrends.map((t) => Number(t.revenue || 0))
  );

  const actionItems = [
    {
      label: "Pending Properties",
      count: needsAttention.pendingProperties,
      subtitle: "Awaiting listing moderation",
      href: "/admin/properties?status=pending",
      icon: Building2,
      tone: "amber",
    },
    {
      label: "Pending Products",
      count: needsAttention.pendingProducts,
      subtitle: "Marketplace uploads to review",
      href: "/admin/products?status=pending",
      icon: Package,
      tone: "amber",
    },
    {
      label: "Disputed Escrow Orders",
      count: needsAttention.disputedOrders,
      subtitle: "Buyer complaints needing resolution",
      href: "/admin/orders?status=DISPUTED",
      icon: ShieldAlert,
      tone: "red",
    },
    {
      label: "Affiliate Payout Requests",
      count: needsAttention.pendingWithdrawals,
      subtitle:
        needsAttention.pendingWithdrawalAmount > 0
          ? `${formatPrice(needsAttention.pendingWithdrawalAmount)} pending payout`
          : "Wallet withdrawals awaiting transfer",
      href: "/admin/payouts",
      icon: Wallet,
      tone: "purple",
    },
    {
      label: "Loan Requests & Disbursements",
      count: needsAttention.pendingLoans,
      subtitle: "Pending approval or disbursement",
      href: "/admin/loans",
      icon: HandCoins,
      tone: "blue",
    },
    {
      label: "Pending Inspections",
      count: needsAttention.pendingInspections,
      subtitle: "Paid bookings awaiting approval/report",
      href: "/admin/inspections",
      icon: ClipboardCheck,
      tone: "indigo",
    },
    {
      label: "Buyer Account Approvals",
      count: needsAttention.pendingBuyerApprovals,
      subtitle: "Buyers awaiting purchase verification",
      href: "/admin/users?role=buyer",
      icon: UserCheck,
      tone: "emerald",
    },
    {
      label: "Invoice Transfer Proofs",
      count: needsAttention.pendingInvoices,
      subtitle: `${needsAttention.totalUnverifiedInvoices} total unverified invoices`,
      href: "/admin/payouts?tab=invoices",
      icon: FileCheck2,
      tone: "orange",
    },
  ];

  const quickConfigLinks = [
    {
      title: "Plans & Subscription Pricing",
      description: "Edit prices, discounts, post limits, or launch new billing cycles",
      href: "/admin/subscriptions?view=plans",
      icon: CreditCard,
    },
    {
      title: "Categories & Property Catalog",
      description: "Manage property/product categories, subcategories & amenities",
      href: "/admin/categories",
      icon: FolderTree,
    },
    {
      title: "Fees, Escrow & Loan Rules",
      description: "Tune inspection fees, VAT/escrow splits, affiliate % & loan tiers",
      href: "/admin/settings",
      icon: Settings,
    },
    {
      title: "Front-Page Merchandising",
      description: "Pin or exclude featured properties and marketplace products",
      href: "/admin/front-page",
      icon: Newspaper,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-gray-200 rounded-2xl p-6 shadow-2xs">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
              Platform Command Center
            </h1>
            {data.currentAdmin?.adminRole && (
              <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                {startCase(data.currentAdmin.adminRole)}
              </span>
            )}
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Real-time snapshot of revenue, escrow holdings, listings, and operational queues across PropertySec.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/settings"
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 px-4 py-2.5 text-xs sm:text-sm font-medium text-gray-700 transition-colors"
          >
            <Settings className="w-4 h-4 text-gray-500" />
            Configure Rules & Fees
          </Link>
          <Link
            href="/admin/subscriptions?view=plans"
            className="inline-flex items-center gap-2 rounded-xl bg-primary hover:bg-blue-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white transition-colors"
          >
            <CreditCard className="w-4 h-4" />
            Manage Plans & Pricing
          </Link>
        </div>
      </div>

      {/* Executive KPI Cards */}
      <StatsWrapper className="lg:grid-cols-4">
        <Stat
          title="30-Day Verified Volume"
          value={formatPrice(kpis.financials.volumeLast30Days)}
          subtitle={`All-time: ${formatPrice(kpis.financials.totalVerifiedVolume)}`}
        />
        <Stat
          title="Escrow Funds Held"
          value={formatPrice(kpis.financials.escrowHeldAmount)}
          subtitle={`${kpis.financials.activeEscrowOrders} active escrow order(s) • Net earned: ${formatPrice(kpis.financials.escrowNetPlatformRevenue)}`}
        />
        <Stat
          title="Registered Users"
          value={String(kpis.users.total)}
          subtitle={`${kpis.users.activeSubscribers} active subscribers • +${kpis.users.newLast30Days} in 30d`}
        />
        <Stat
          title="Live Marketplace Catalog"
          value={String(
            kpis.listings.publishedProperties + kpis.listings.publishedProducts
          )}
          subtitle={`${kpis.listings.publishedProperties} properties • ${kpis.listings.publishedProducts} products`}
        />
      </StatsWrapper>

      {/* Secondary Revenue & Credit Breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <p className="text-xs font-medium text-gray-500">Subscription Revenue</p>
          <p className="text-lg font-bold text-gray-900 mt-1">
            {formatPrice(kpis.financials.subscriptionRevenue)}
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">
            {kpis.users.activeSubscribers} active plan holders
          </p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <p className="text-xs font-medium text-gray-500">Inspection Revenue</p>
          <p className="text-lg font-bold text-gray-900 mt-1">
            {formatPrice(kpis.financials.inspectionRevenue)}
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">
            Verified property inspection bookings
          </p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <p className="text-xs font-medium text-gray-500">Active Loan Book</p>
          <p className="text-lg font-bold text-gray-900 mt-1">
            {kpis.loansAndInvestments.activeDisbursedLoans} Active Loans
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">
            {kpis.loansAndInvestments.overdueLoans} overdue • {kpis.loansAndInvestments.totalLoans} total applications
          </p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          <p className="text-xs font-medium text-gray-500">Co-Investment Capital</p>
          <p className="text-lg font-bold text-gray-900 mt-1">
            {formatPrice(kpis.loansAndInvestments.coInvestmentRaised)}
          </p>
          <p className="text-[11px] text-gray-400 mt-0.5">
            {kpis.loansAndInvestments.openCoInvestments} open offering(s)
          </p>
        </div>
      </div>

      {/* Needs Attention Queue */}
      <section className="bg-white border border-gray-200 rounded-2xl p-6 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {needsAttention.totalActionItems > 0 ? (
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 border border-amber-200">
                <AlertTriangle className="w-4 h-4" />
              </span>
            ) : (
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200">
                <CheckCircle2 className="w-4 h-4" />
              </span>
            )}
            <div>
              <h2 className="text-base sm:text-lg font-bold text-gray-900">
                Needs Attention ({needsAttention.totalActionItems})
              </h2>
              <p className="text-xs text-gray-500">
                Click any queue below to review and resolve pending items immediately.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {actionItems.map((item) => {
            const hasPending = item.count > 0;
            return (
              <Link
                key={item.label}
                href={item.href}
                className={cn(
                  "group rounded-xl border p-4 transition-all flex flex-col justify-between",
                  hasPending
                    ? "border-amber-200/90 bg-amber-50/30 hover:bg-amber-50/70 hover:border-amber-300"
                    : "border-gray-200 bg-gray-50/40 hover:bg-gray-50"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="p-2 rounded-lg bg-white border border-gray-200 text-gray-700">
                    <item.icon className="w-4 h-4" />
                  </div>
                  <span
                    className={cn(
                      "inline-flex items-center justify-center min-w-[28px] h-6 px-2 rounded-full text-xs font-bold",
                      hasPending
                        ? item.tone === "red"
                          ? "bg-red-600 text-white"
                          : "bg-amber-500 text-white"
                        : "bg-gray-200 text-gray-600"
                    )}
                  >
                    {item.count}
                  </span>
                </div>

                <div className="mt-3">
                  <p className="text-sm font-semibold text-gray-900 group-hover:text-primary transition-colors flex items-center justify-between">
                    <span>{item.label}</span>
                    <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-0.5 transition-transform" />
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">
                    {item.subtitle}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Quick Admin Flexibility Controls */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {quickConfigLinks.map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="group bg-white border border-gray-200 hover:border-primary/40 rounded-2xl p-5 shadow-2xs transition-all flex flex-col justify-between"
          >
            <div>
              <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-3">
                <card.icon className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-gray-900 group-hover:text-primary transition-colors">
                {card.title}
              </h3>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                {card.description}
              </p>
            </div>
            <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary">
              <span>Open Controls</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </Link>
        ))}
      </section>

      {/* Trends + Role Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-gray-200 rounded-2xl p-6 shadow-2xs">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                6-Month Verified Transaction Volume & Signups
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Monthly payment volume alongside new account registrations
              </p>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-3 items-end h-48 pt-6 border-b border-gray-100 pb-3">
            {monthlyTrends.map((item) => {
              const heightPct = Math.max(
                6,
                Math.round((Number(item.revenue || 0) / maxRevenue) * 100)
              );
              return (
                <div
                  key={item.month}
                  className="flex flex-col items-center justify-end h-full gap-2"
                >
                  <span className="text-[10px] font-semibold text-gray-600 truncate max-w-full">
                    {item.revenue > 0 ? formatPrice(item.revenue) : "₦0"}
                  </span>
                  <div className="w-full max-w-[44px] bg-gray-100 rounded-t-lg h-28 flex items-end overflow-hidden">
                    <div
                      className="w-full bg-primary rounded-t-lg transition-all"
                      style={{ height: `${heightPct}%` }}
                      title={`${item.label}: ${formatPrice(item.revenue)} (${item.signups} signups)`}
                    />
                  </div>
                  <div className="text-center">
                    <p className="text-[11px] font-medium text-gray-700">
                      {item.label.split(" ")[0]}
                    </p>
                    <p className="text-[10px] text-gray-400">
                      +{item.signups} users
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-2xs flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" />
              Users by Role
            </h3>
            <p className="text-xs text-gray-500 mt-0.5 mb-4">
              Account distribution across ecosystem roles
            </p>

            <div className="space-y-3">
              {Object.entries(kpis.users.byRole)
                .sort((a, b) => b[1] - a[1])
                .map(([role, count]) => {
                  const pct =
                    kpis.users.total > 0
                      ? Math.round((count / kpis.users.total) * 100)
                      : 0;
                  return (
                    <div key={role} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <Link
                          href={`/admin/users?role=${role}`}
                          className="font-medium text-gray-700 hover:text-primary capitalize"
                        >
                          {startCase(role)}
                        </Link>
                        <span className="text-gray-500 font-semibold">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full"
                          style={{ width: `${Math.max(3, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          <Link
            href="/admin/users"
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
          >
            <span>Manage all users & admin roles</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Recent Transactions & Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-gray-900">
              Recent Platform Transactions
            </h3>
          </div>

          {recentTransactions.length === 0 ? (
            <p className="text-sm text-gray-500 py-8 text-center">
              No transactions recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {tx.narration || startCase(tx.transactionType || tx.type)}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {tx.user?.fullName || tx.user?.email || tx.reference} •{" "}
                      {tx.createdAt ? formatDate(tx.createdAt) : ""}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-gray-900">
                      {formatPrice(tx.actualAmount || tx.amount || 0)}
                    </p>
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase",
                        tx.status === "SUCCESS"
                          ? "bg-emerald-50 text-emerald-700"
                          : tx.status === "PENDING"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-gray-100 text-gray-600"
                      )}
                    >
                      {tx.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <History className="w-4 h-4 text-primary" />
                Recent Admin Activity
              </h3>
              <Link
                href="/admin/audit-logs"
                className="text-xs font-semibold text-primary hover:underline"
              >
                View full log
              </Link>
            </div>

            {recentAuditLogs.length === 0 ? (
              <p className="text-sm text-gray-500 py-8 text-center">
                Admin configuration and moderation actions will appear here.
              </p>
            ) : (
              <div className="divide-y divide-gray-100">
                {recentAuditLogs.map((log) => (
                  <div key={log.id} className="py-3 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-mono font-medium text-gray-700">
                        {log.action}
                      </span>
                      <span className="text-[11px] text-gray-400">
                        {log.createdAt ? formatDate(log.createdAt) : ""}
                      </span>
                    </div>
                    <p className="text-xs text-gray-700 mt-1">
                      {log.summary || `${log.entityType} ${log.entityId || ""}`}
                    </p>
                    <p className="text-[11px] text-gray-400">
                      By {log.admin?.fullName || log.adminEmail || "Admin"}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
