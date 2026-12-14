"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { updateCoInvestmentStatusAction } from "@/actions/admin-flexibility";
import { formatPrice } from "@/lib/payment";
import { formatDate } from "@/lib/date";
import { showToaster } from "@/lib/general";
import TopHeading from "../misc/TopHeading";
import EmptyState from "../misc/Empty";
import CustomButton from "../buttons/CustomButton";
import { CREATE_CO_INVEST_ROUTE } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { SelectField } from "@/components/ui/select-field";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  Lock,
  Plus,
  ShieldCheck,
  XCircle,
} from "lucide-react";

const STATUS_OPTIONS = [
  "PENDING_REVIEW",
  "OPEN",
  "PAUSED",
  "FUNDED",
  "ACTIVE",
  "CLOSED",
  "REJECTED",
  "CANCELLED",
] as const;

const FILTER_TABS = [
  { id: "ALL", label: "All" },
  { id: "PENDING_REVIEW", label: "Pending Review" },
  { id: "OPEN", label: "Open" },
  { id: "FUNDED", label: "Funded" },
  { id: "CLOSED", label: "Closed" },
  { id: "REJECTED", label: "Rejected" },
] as const;

type FilterTabId = (typeof FILTER_TABS)[number]["id"];

function formatStatusLabel(status: string): string {
  return status
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

interface Props {
  projects: any[];
}

export default function AdminCoInvestmentsManager({ projects }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [filterStatus, setFilterStatus] = useState<FilterTabId>("ALL");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  const pendingCount = projects.filter(
    (p) => p.status === "PENDING_REVIEW"
  ).length;

  const filtered = projects.filter((p) => {
    if (filterStatus === "ALL") return true;
    if (filterStatus === "FUNDED") {
      return p.status === "FUNDED" || p.status === "ACTIVE";
    }
    if (filterStatus === "CLOSED") {
      return p.status === "CLOSED" || p.status === "PAUSED";
    }
    if (filterStatus === "REJECTED") {
      return p.status === "REJECTED" || p.status === "CANCELLED";
    }
    return p.status === filterStatus;
  });

  const handleUpdate = (
    projectId: string,
    payload: {
      status: (typeof STATUS_OPTIONS)[number];
      titleVerified?: boolean;
      reviewNote?: string | null;
    },
    successMsg?: string
  ) => {
    startTransition(async () => {
      const res: any = await updateCoInvestmentStatusAction(projectId, payload);
      if (res?.success === false || res?.requestFail) {
        showToaster(
          res?.message || "Failed to update co-investment offering",
          "destructive"
        );
        return;
      }
      showToaster(
        successMsg ||
          `Project status updated to ${formatStatusLabel(payload.status)}`,
        "success"
      );
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <TopHeading title="Co-Investments" />
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Review verification documents, confirm property titles, and manage co-ownership offerings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {pendingCount > 0 && (
            <button
              type="button"
              onClick={() => setFilterStatus("PENDING_REVIEW")}
              className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 hover:bg-amber-100 transition-colors cursor-pointer"
            >
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              <span className="tabular-nums">{pendingCount} Pending Review</span>
            </button>
          )}

          <CustomButton
            as="link"
            href={`${CREATE_CO_INVEST_ROUTE}?from=admin`}
            linkClassName="w-auto inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>New Offering</span>
          </CustomButton>
        </div>
      </div>

      {/* Unified Table Surface */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3 bg-gray-50/50">
          <div className="inline-flex flex-wrap items-center gap-1">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterStatus(tab.id)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors",
                  filterStatus === tab.id
                    ? "bg-primary text-white shadow-2xs"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <span className="text-xs text-gray-500 tabular-nums">
            {filtered.length} {filtered.length === 1 ? "offering" : "offerings"}
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No co-investment offerings found"
              message="Offerings submitted by developers, landlords, lawyers, or admins will appear here."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/80 text-[11px] font-medium uppercase tracking-wider text-gray-500">
                  <th className="py-3 px-4">Offering</th>
                  <th className="py-3 px-4">Funding</th>
                  <th className="py-3 px-4">Slots</th>
                  <th className="py-3 px-4">Verification</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filtered.map((proj) => {
                  const target = Number(proj.targetAmount || 0);
                  const raised = Number(proj.amountRaised || 0);
                  const pct =
                    target > 0
                      ? Math.min(100, Math.round((raised / target) * 100))
                      : 0;
                  const soldSlots =
                    Number(proj.totalSlots || 0) -
                    Number(proj.availableSlots || 0);
                  const docs: any[] = Array.isArray(proj.documents)
                    ? proj.documents
                    : [];
                  const isExpanded =
                    expandedId === proj.id ||
                    (expandedId === null && proj.status === "PENDING_REVIEW");
                  const noteVal =
                    reviewNotes[proj.id] !== undefined
                      ? reviewNotes[proj.id]
                      : proj.reviewNote || "";

                  return (
                    <React.Fragment key={proj.id}>
                      <tr
                        className={cn(
                          "hover:bg-gray-50/60 transition-colors",
                          proj.status === "PENDING_REVIEW" &&
                            "border-l-2 border-l-amber-400"
                        )}
                      >
                        <td className="py-3.5 px-4 max-w-[260px]">
                          <p className="font-medium text-gray-900 truncate">
                            {proj.title}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {proj.location} ·{" "}
                            {proj.creator?.fullName ||
                              proj.creator?.email ||
                              "Sponsor"}
                          </p>
                        </td>

                        <td className="py-3.5 px-4 min-w-[170px] tabular-nums">
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="font-medium text-gray-900">
                              {formatPrice(raised, proj.currency || "NGN")}
                            </span>
                            <span className="text-gray-500">{pct}%</span>
                          </div>
                          <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-primary rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <p className="text-[11px] text-gray-400 mt-0.5">
                            Target {formatPrice(target, proj.currency || "NGN")}
                          </p>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap tabular-nums">
                          <p className="text-xs font-medium text-gray-900">
                            {soldSlots} of {proj.totalSlots} sold
                          </p>
                          <p className="text-[11px] text-gray-500">
                            {formatPrice(
                              proj.pricePerSlot,
                              proj.currency || "NGN"
                            )}{" "}
                            per slot
                          </p>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex flex-col gap-0.5 text-xs">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 font-medium",
                                proj.titleVerified
                                  ? "text-emerald-700"
                                  : "text-gray-500"
                              )}
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                              {proj.titleVerified ? "Verified" : "Unverified"}
                            </span>
                            <span className="text-[11px] text-gray-400 tabular-nums">
                              {docs.length}{" "}
                              {docs.length === 1 ? "document" : "documents"}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-700">
                            <span
                              className={cn(
                                "h-1.5 w-1.5 rounded-full",
                                proj.status === "OPEN" || proj.status === "ACTIVE"
                                  ? "bg-emerald-500"
                                  : proj.status === "PENDING_REVIEW"
                                    ? "bg-amber-500"
                                    : proj.status === "REJECTED" ||
                                        proj.status === "CANCELLED"
                                      ? "bg-red-500"
                                      : "bg-primary"
                              )}
                            />
                            {formatStatusLabel(proj.status)}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <Link
                              href={`/co-invest/${proj.id}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                            >
                              Preview
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedId(isExpanded ? "__none__" : proj.id)
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                            >
                              <span>{isExpanded ? "Close" : "Review"}</span>
                              {isExpanded ? (
                                <ChevronUp className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-gray-50/70">
                          <td colSpan={6} className="p-5 border-t border-gray-100">
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
                              {/* Left: Terms & Documents */}
                              <div className="lg:col-span-7 space-y-4">
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                                  <div>
                                    <span className="text-gray-500 block">
                                      Title Type
                                    </span>
                                    <span className="font-medium text-gray-900">
                                      {proj.titleDocumentType || "Not specified"}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-gray-500 block">
                                      Legal Structure
                                    </span>
                                    <span className="font-medium text-gray-900">
                                      {proj.legalStructure
                                        ? formatStatusLabel(
                                            String(proj.legalStructure)
                                          )
                                        : "Not specified"}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-gray-500 block">
                                      Projected Return
                                    </span>
                                    <span className="font-medium text-gray-900 tabular-nums">
                                      {proj.expectedRoiPercent ?? "—"}%{" "}
                                      {proj.roiBasis === "ANNUALIZED"
                                        ? "p.a."
                                        : "total"}{" "}
                                      ·{" "}
                                      {proj.payoutFrequency
                                        ? formatStatusLabel(
                                            String(proj.payoutFrequency)
                                          )
                                        : "At maturity"}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-gray-500 block">
                                      Sponsor Equity
                                    </span>
                                    <span className="font-medium text-gray-900 tabular-nums">
                                      {proj.vendorEquityPercent ?? 0}% retained
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-gray-500 block">
                                      Management Fee
                                    </span>
                                    <span className="font-medium text-gray-900 tabular-nums">
                                      {proj.managementFeePercent ?? 0}% p.a.
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-gray-500 block">
                                      Submitted
                                    </span>
                                    <span className="font-medium text-gray-900">
                                      {proj.createdAt
                                        ? formatDate(proj.createdAt)
                                        : "—"}
                                    </span>
                                  </div>
                                </div>

                                {proj.fullAddress && (
                                  <div>
                                    <span className="text-gray-500 font-medium">
                                      Street Address:{" "}
                                    </span>
                                    <span className="text-gray-800">
                                      {proj.fullAddress}
                                    </span>
                                  </div>
                                )}

                                {proj.exitStrategy && (
                                  <div>
                                    <span className="text-gray-500 font-medium">
                                      Exit Strategy:{" "}
                                    </span>
                                    <span className="text-gray-800">
                                      {proj.exitStrategy}
                                    </span>
                                  </div>
                                )}

                                <div>
                                  <span className="text-gray-700 font-semibold block mb-2">
                                    Submitted Documents ({docs.length})
                                  </span>
                                  {docs.length === 0 ? (
                                    <p className="text-gray-500 italic">
                                      No document files attached.
                                    </p>
                                  ) : (
                                    <div className="flex flex-wrap gap-2">
                                      {docs.map((doc) => (
                                        <a
                                          key={doc.id || doc.fileUrl}
                                          href={doc.fileUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-800 hover:border-primary hover:text-primary"
                                        >
                                          {doc.visibility === "admin_only" ? (
                                            <Lock className="h-3.5 w-3.5 text-amber-600" />
                                          ) : (
                                            <FileText className="h-3.5 w-3.5 text-sky-600" />
                                          )}
                                          <span>{doc.label}</span>
                                          <span className="text-[10px] text-gray-400">
                                            (
                                            {doc.visibility === "admin_only"
                                              ? "Private"
                                              : "Public"}
                                            )
                                          </span>
                                          <ExternalLink className="h-3 w-3 text-gray-400" />
                                        </a>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Right: Moderation Desk */}
                              <div className="lg:col-span-5 rounded-xl border border-gray-200 bg-white p-4 space-y-3">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-semibold text-gray-900">
                                    Moderation Action
                                  </span>
                                  <SelectField
                                    disabled={isPending}
                                    value={proj.status}
                                    onChange={(e) =>
                                      handleUpdate(proj.id, {
                                        status: e.target.value as any,
                                        reviewNote: noteVal || null,
                                      })
                                    }
                                    className="rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium"
                                  >
                                    {STATUS_OPTIONS.map((st) => (
                                      <option key={st} value={st}>
                                        {formatStatusLabel(st)}
                                      </option>
                                    ))}
                                  </SelectField>
                                </div>

                                <div>
                                  <label className="block text-xs font-medium text-gray-700 mb-1">
                                    Review Note (visible to sponsor)
                                  </label>
                                  <input
                                    type="text"
                                    value={noteVal}
                                    onChange={(e) =>
                                      setReviewNotes((prev) => ({
                                        ...prev,
                                        [proj.id]: e.target.value,
                                      }))
                                    }
                                    placeholder="e.g. C of O verified at Lagos Land Registry."
                                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/20"
                                  />
                                </div>

                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                  <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() =>
                                      handleUpdate(
                                        proj.id,
                                        {
                                          status: "OPEN",
                                          titleVerified: true,
                                          reviewNote:
                                            noteVal ||
                                            "Title and offering terms verified by PropertySec.",
                                        },
                                        "Offering verified and published for buyers"
                                      )
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    <span>Verify & Approve</span>
                                  </button>

                                  <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() =>
                                      handleUpdate(
                                        proj.id,
                                        {
                                          status: proj.status,
                                          titleVerified: !proj.titleVerified,
                                          reviewNote: noteVal || null,
                                        },
                                        proj.titleVerified
                                          ? "Title verification badge removed"
                                          : "Marked title as verified"
                                      )
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
                                  >
                                    <ShieldCheck className="h-3.5 w-3.5" />
                                    <span>
                                      {proj.titleVerified
                                        ? "Unmark Verified"
                                        : "Mark Verified"}
                                    </span>
                                  </button>

                                  {proj.status !== "REJECTED" && (
                                    <button
                                      type="button"
                                      disabled={isPending}
                                      onClick={() =>
                                        handleUpdate(
                                          proj.id,
                                          {
                                            status: "REJECTED",
                                            titleVerified: false,
                                            reviewNote:
                                              noteVal ||
                                              "Requires clearer title or valuation documentation before publishing.",
                                          },
                                          "Offering rejected and feedback sent to sponsor"
                                        )
                                      }
                                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                                    >
                                      <XCircle className="h-3.5 w-3.5" />
                                      <span>Reject</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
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
