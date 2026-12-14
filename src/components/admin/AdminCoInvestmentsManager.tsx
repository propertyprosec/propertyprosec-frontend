"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { updateCoInvestmentStatusAction } from "@/actions/admin-flexibility";
import { formatPrice } from "@/lib/payment";
import { formatDate } from "@/lib/date";
import { showToaster } from "@/lib/general";
import TopHeading from "../misc/TopHeading";
import EmptyState from "../misc/Empty";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { SelectField } from "@/components/ui/select-field";
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Lock,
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

interface Props {
  projects: any[];
}

export default function AdminCoInvestmentsManager({ projects }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  const pendingCount = projects.filter(
    (p) => p.status === "PENDING_REVIEW"
  ).length;

  const filtered =
    filterStatus === "ALL"
      ? projects
      : projects.filter((p) => p.status === filterStatus);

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
        successMsg || `Project status updated to ${payload.status}`,
        "success"
      );
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <TopHeading title="Co-Investment Offerings Governance" />
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Review vendor due-diligence documents, verify property titles, and
            approve or manage co-ownership offerings before buyers invest.
          </p>
        </div>

        {pendingCount > 0 && (
          <button
            type="button"
            onClick={() => setFilterStatus("PENDING_REVIEW")}
            className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition-colors self-start"
          >
            <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
            <span>{pendingCount} Pending Verification</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {["ALL", ...STATUS_OPTIONS].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilterStatus(st)}
            className={cn(
              "px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors",
              filterStatus === st
                ? "bg-primary text-white"
                : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
            )}
          >
            {st.replace("_", " ")}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No co-investment projects found"
          message="Co-ownership offerings submitted by developers, landlords, lawyers, or admins will appear here."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((proj) => {
            const target = Number(proj.targetAmount || 0);
            const raised = Number(proj.amountRaised || 0);
            const pct =
              target > 0
                ? Math.min(100, Math.round((raised / target) * 100))
                : 0;
            const docs: any[] = Array.isArray(proj.documents)
              ? proj.documents
              : [];
            const isExpanded =
              expandedId === proj.id || proj.status === "PENDING_REVIEW";
            const noteVal =
              reviewNotes[proj.id] !== undefined
                ? reviewNotes[proj.id]
                : proj.reviewNote || "";

            return (
              <div
                key={proj.id}
                className={cn(
                  "bg-white border rounded-2xl p-5 shadow-2xs space-y-4",
                  proj.status === "PENDING_REVIEW"
                    ? "border-amber-300 ring-1 ring-amber-100"
                    : "border-gray-200"
                )}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-gray-900">
                        {proj.title}
                      </h3>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                          proj.status === "OPEN"
                            ? "bg-emerald-50 text-emerald-700"
                            : proj.status === "PENDING_REVIEW"
                              ? "bg-amber-50 text-amber-800"
                              : proj.status === "PAUSED" ||
                                  proj.status === "CANCELLED" ||
                                  proj.status === "REJECTED"
                                ? "bg-red-50 text-red-700"
                                : "bg-blue-50 text-blue-700"
                        )}
                      >
                        {proj.status.replace("_", " ")}
                      </span>
                      {proj.titleVerified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Title Verified
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500">
                      {proj.location}
                      {proj.propertyType ? ` • ${proj.propertyType}` : ""}
                      {proj.developmentStage
                        ? ` (${String(proj.developmentStage).replace(/_/g, " ")})`
                        : ""}{" "}
                      • Submitted by{" "}
                      <span className="font-medium text-gray-700">
                        {proj.creator?.fullName || proj.creator?.email || "N/A"}
                      </span>{" "}
                      {proj.creator?.role ? `(${proj.creator.role})` : ""} •{" "}
                      {proj.createdAt ? formatDate(proj.createdAt) : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                      href={`/co-invest/${proj.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-100"
                    >
                      <span>Preview Page</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(expandedId === proj.id ? null : proj.id)
                      }
                      className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                    >
                      {isExpanded ? "Hide Due Diligence" : "Inspect Details"}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <label className="text-xs font-semibold text-gray-600">
                        Status:
                      </label>
                      <SelectField
                        disabled={isPending}
                        value={proj.status}
                        onChange={(e) =>
                          handleUpdate(proj.id, {
                            status: e.target.value as any,
                            reviewNote: noteVal || null,
                          })
                        }
                        className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold"
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </SelectField>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-gray-600">
                      Raised:{" "}
                      <strong className="text-gray-900">
                        {formatPrice(raised, proj.currency || "NGN")}
                      </strong>{" "}
                      of {formatPrice(target, proj.currency || "NGN")} ({pct}%)
                      {proj.propertyValuation
                        ? ` • Valuation: ${formatPrice(proj.propertyValuation, proj.currency || "NGN")}`
                        : ""}
                    </span>
                    <span className="text-gray-600">
                      {Number(proj.totalSlots) - Number(proj.availableSlots)} /{" "}
                      {proj.totalSlots} slots sold •{" "}
                      {formatPrice(proj.pricePerSlot, proj.currency || "NGN")}
                      /slot
                    </span>
                  </div>
                  <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {isExpanded && (
                  <div className="rounded-xl border border-gray-200 bg-slate-50/70 p-4 space-y-4 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <div>
                        <span className="text-gray-500 block">Title Type</span>
                        <span className="font-semibold text-gray-900">
                          {proj.titleDocumentType || "Not specified"}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-500 block">
                          Legal Structure
                        </span>
                        <span className="font-semibold text-gray-900">
                          {proj.legalStructure
                            ? String(proj.legalStructure).replace(/_/g, " ")
                            : "Not specified"}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-500 block">
                          Return & Payout
                        </span>
                        <span className="font-semibold text-gray-900">
                          {proj.expectedRoiPercent ?? "—"}%{" "}
                          {proj.roiBasis === "ANNUALIZED" ? "p.a." : "total"} •{" "}
                          {proj.payoutFrequency
                            ? String(proj.payoutFrequency).replace(/_/g, " ")
                            : "At maturity"}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-500 block">
                          Vendor Equity / Mgmt Fee
                        </span>
                        <span className="font-semibold text-gray-900">
                          {proj.vendorEquityPercent ?? 0}% retained •{" "}
                          {proj.managementFeePercent ?? 0}% fee
                        </span>
                      </div>
                    </div>

                    {proj.fullAddress && (
                      <div>
                        <span className="text-gray-500 font-medium">
                          Exact Address:{" "}
                        </span>
                        <span className="text-gray-800">{proj.fullAddress}</span>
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
                        Submitted Verification & Legal Documents ({docs.length})
                      </span>
                      {docs.length === 0 ? (
                        <p className="text-gray-500 italic">
                          No document files attached to this offering.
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
                                ({doc.visibility === "admin_only" ? "Admin-Only" : "Buyer-Visible"})
                              </span>
                              <ExternalLink className="h-3 w-3 text-gray-400" />
                            </a>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="pt-2 border-t border-gray-200 space-y-3">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1">
                          Admin Review Note (shown to vendor)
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
                          placeholder="e.g. C of O verified at Lagos Land Registry; approved for public slot subscription."
                          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-primary/30"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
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
                              "Offering verified and published (OPEN) for buyers"
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Verify Title & Approve (OPEN)</span>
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
                          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>
                            {proj.titleVerified
                              ? "Unmark Title Verified"
                              : "Toggle Title Verified"}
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
                                "Offering rejected and feedback sent to vendor"
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>Reject Submission</span>
                          </button>
                        )}
                      </div>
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
}
