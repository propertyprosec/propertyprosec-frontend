"use client";

import React, { useState, useTransition } from "react";
import { updateCoInvestmentStatusAction } from "@/actions/admin-flexibility";
import { formatPrice } from "@/lib/payment";
import { formatDate } from "@/lib/date";
import { showToaster } from "@/lib/general";
import TopHeading from "../misc/TopHeading";
import EmptyState from "../misc/Empty";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { SelectField } from "@/components/ui/select-field";

const STATUS_OPTIONS = [
  "OPEN",
  "PAUSED",
  "FUNDED",
  "ACTIVE",
  "CLOSED",
  "CANCELLED",
] as const;

interface Props {
  projects: any[];
}

export default function AdminCoInvestmentsManager({ projects }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [filterStatus, setFilterStatus] = useState<string>("ALL");

  const filtered =
    filterStatus === "ALL"
      ? projects
      : projects.filter((p) => p.status === filterStatus);

  const handleStatusChange = (
    projectId: string,
    status: (typeof STATUS_OPTIONS)[number]
  ) => {
    startTransition(async () => {
      const res: any = await updateCoInvestmentStatusAction(projectId, {
        status,
      });
      if (res?.success === false || res?.requestFail) {
        showToaster(
          res?.message || "Failed to update co-investment status",
          "destructive"
        );
        return;
      }
      showToaster(`Project status updated to ${status}`, "success");
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <TopHeading title="Co-Investment Offerings Governance" />
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Monitor slot sales, investor participation, and pause, close, or activate co-ownership offerings.
        </p>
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
            {st}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No co-investment projects found"
          message="Co-ownership offerings created by admins, developers, landlords, or lawyers will appear here."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((proj) => {
            const target = Number(proj.targetAmount || 0);
            const raised = Number(proj.amountRaised || 0);
            const pct =
              target > 0 ? Math.min(100, Math.round((raised / target) * 100)) : 0;

            return (
              <div
                key={proj.id}
                className="bg-white border border-gray-200 rounded-2xl p-5 shadow-2xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-gray-900">
                        {proj.title}
                      </h3>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                          proj.status === "OPEN"
                            ? "bg-emerald-50 text-emerald-700"
                            : proj.status === "PAUSED" ||
                                proj.status === "CANCELLED"
                              ? "bg-red-50 text-red-700"
                              : "bg-blue-50 text-blue-700"
                        )}
                      >
                        {proj.status}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500">
                      {proj.location} • Created by{" "}
                      {proj.creator?.fullName || proj.creator?.email || "N/A"} •{" "}
                      {proj.createdAt ? formatDate(proj.createdAt) : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <label className="text-xs font-semibold text-gray-600">
                      Status:
                    </label>
                    <SelectField
                      disabled={isPending}
                      value={proj.status}
                      onChange={(e) =>
                        handleStatusChange(proj.id, e.target.value as any)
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

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-600">
                      Raised:{" "}
                      <strong className="text-gray-900">
                        {formatPrice(raised, proj.currency || "NGN")}
                      </strong>{" "}
                      of {formatPrice(target, proj.currency || "NGN")} ({pct}%)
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
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
