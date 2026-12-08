"use client";

import React, { useState } from "react";
import { IProperty } from "@/interface/property";
import { computeClientEscrowSplit } from "@/interface/order";
import { formatPrice } from "@/lib/payment";
import { getJourneyConfig } from "@/lib/propertyJourney";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  ShieldCheck,
} from "lucide-react";

interface Props {
  property: IProperty;
  purchases?: any[];
}

type StepStatus = "completed" | "current" | "upcoming";

const STEP_STYLES: Record<
  StepStatus,
  { badge: string; badgeText: string; ring: string }
> = {
  completed: {
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    badgeText: "Completed",
    ring: "border-emerald-200 bg-emerald-50/40",
  },
  current: {
    badge: "bg-sky-50 text-primary border-sky-200",
    badgeText: "Current Step",
    ring: "border-primary/30 bg-sky-50/40",
  },
  upcoming: {
    badge: "bg-gray-100 text-gray-500 border-gray-200",
    badgeText: "Upcoming",
    ring: "border-gray-200 bg-white",
  },
};

const PropertyJourneyTracker: React.FC<Props> = ({
  property,
  purchases = [],
}) => {
  const [showBreakdown, setShowBreakdown] = useState(true);

  const journey = getJourneyConfig({
    itemType: "property",
    categoryName: property.category?.name,
    propertyType: property.type,
  });

  const split = computeClientEscrowSplit(Number(property.price || 0));
  const currency = property.currency || "NGN";

  const inspections = property.inspections || [];
  const hasInspection = inspections.length > 0;
  const inspectionApproved = inspections.some(
    (item) =>
      item.inspectionStatus === "COMPLETED" ||
      (item as { approvalStatus?: string }).approvalStatus === "approved"
  );

  const activePurchase = purchases.find(
    (p) => p?.purchaseStatus !== "REFUNDED" && p?.purchaseStatus !== "CANCELLED"
  );
  const isSoldOrInEscrow =
    property.availability === "sold" || Boolean(activePurchase);
  const isCompleted = activePurchase?.purchaseStatus === "COMPLETED";

  const getStepStatus = (index: number): StepStatus => {
    if (isCompleted) return "completed";

    if (isSoldOrInEscrow) {
      if (index <= 1) return "completed";
      if (index === 2) return "current";
      return "upcoming";
    }

    if (inspectionApproved) {
      if (index === 0) return "completed";
      if (index === 1) return "current";
      return "upcoming";
    }

    if (index === 0) return "current";
    return "upcoming";
  };

  return (
    <div className="mb-6 rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
              Prosec Escrow Journey
            </p>
            <h3 className="text-sm font-bold text-gray-900">
              {journey.channelLabel}
            </h3>
          </div>
        </div>
        <span className="rounded-md bg-sky-50 border border-sky-200 px-2.5 py-1 text-[11px] font-semibold text-primary">
          {journey.channelBadge}
        </span>
      </div>

      <div className="space-y-2.5">
        {journey.milestones.map((milestone, index) => {
          const status = getStepStatus(index);
          const style = STEP_STYLES[status];
          const extraInspectionNote =
            index === 0 && hasInspection && !inspectionApproved && !isSoldOrInEscrow
              ? " (Inspection fee paid — awaiting viewing completion)"
              : "";

          return (
            <div
              key={milestone.title}
              className={`rounded-xl border px-3.5 py-2.5 transition-colors ${style.ring}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 shrink-0">
                    {status === "completed" ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : status === "current" ? (
                      <Clock className="h-4 w-4 text-primary" />
                    ) : (
                      <Circle className="h-4 w-4 text-gray-300" />
                    )}
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-gray-900">
                      {milestone.title}
                    </p>
                    <p className="text-[11px] text-gray-600 mt-0.5 leading-relaxed">
                      {milestone.description}
                      {extraInspectionNote}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase ${style.badge}`}
                >
                  {style.badgeText}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-gray-200 bg-gray-50/80 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowBreakdown((prev) => !prev)}
          className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs font-semibold text-gray-800 hover:bg-gray-100/70 transition-colors"
        >
          <span>Capital & Monetization Split (100% Held by Prosec)</span>
          {showBreakdown ? (
            <ChevronUp className="h-4 w-4 text-gray-500" />
          ) : (
            <ChevronDown className="h-4 w-4 text-gray-500" />
          )}
        </button>

        {showBreakdown && (
          <div className="border-t border-gray-200 px-3.5 py-3 space-y-2 text-xs">
            <div className="flex items-center justify-between text-gray-700">
              <span>{journey.payerLabel} Pays to Prosec Escrow</span>
              <span className="font-bold text-gray-900">
                {formatPrice(split.total, currency)}{" "}
                <span className="font-normal text-[11px] text-gray-500">
                  (Price + 7.5% VAT)
                </span>
              </span>
            </div>
            <div className="flex items-center justify-between text-gray-700">
              <span>Held by Prosec Until {journey.handoverNoun}</span>
              <span className="font-semibold text-primary">100% Protected</span>
            </div>
            <div className="flex items-center justify-between text-gray-700">
              <span>{journey.counterpartyLabel} Payout (On Confirmation)</span>
              <span className="font-semibold text-emerald-700">
                {formatPrice(split.vendorAmount, currency)} (90%)
              </span>
            </div>
            <div className="flex items-center justify-between text-gray-700">
              <span>Prosec Platform Commission</span>
              <span className="font-semibold text-gray-900">
                {formatPrice(split.platformFee, currency)} (10% incl. 2.5%
                affiliate)
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PropertyJourneyTracker;
