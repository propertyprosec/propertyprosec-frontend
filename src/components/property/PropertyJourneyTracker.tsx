"use client";

import React, { useState } from "react";
import { IProperty } from "@/interface/property";
import { computeClientEscrowSplit } from "@/interface/order";
import { formatPrice } from "@/lib/payment";
import { getJourneyConfig } from "@/lib/propertyJourney";
import { useUser } from "@/hooks/useUser";
import { USER_ROLE } from "@/constants/user";
import { cn } from "@/lib/utils";
import { Check, ChevronDown, ChevronUp } from "lucide-react";

interface Props {
  property: IProperty;
  purchases?: any[];
}

type StepStatus = "completed" | "current" | "upcoming";

const PropertyJourneyTracker: React.FC<Props> = ({
  property,
  purchases = [],
}) => {
  const { user } = useUser();
  const [showBreakdown, setShowBreakdown] = useState(false);

  const isAdmin = user?.role === USER_ROLE.ADMIN;
  const isOwner = Boolean(user?.id && user.id === property.userId);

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
    <div className="mb-6 p-4 rounded-xl bg-gray-50 border border-gray-200/80 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
          How Purchase Works ({journey.channelLabel})
        </h3>
        <span className="text-xs text-gray-500">Escrow protected</span>
      </div>

      <ol className="space-y-2.5">
        {journey.milestones.map((milestone, index) => {
          const status = getStepStatus(index);
          const extraInspectionNote =
            index === 0 &&
            hasInspection &&
            !inspectionApproved &&
            !isSoldOrInEscrow
              ? " (Viewing booked)"
              : "";

          return (
            <li key={milestone.title} className="flex items-start gap-2.5">
              <span
                className={cn(
                  "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold",
                  status === "completed"
                    ? "bg-emerald-600 text-white"
                    : status === "current"
                      ? "bg-primary text-white"
                      : "border border-gray-300 bg-white text-gray-400"
                )}
              >
                {status === "completed" ? (
                  <Check className="h-3 w-3 stroke-[2.5]" />
                ) : (
                  index + 1
                )}
              </span>
              <div className="min-w-0 text-xs">
                <p
                  className={cn(
                    "font-medium",
                    status === "upcoming" ? "text-gray-500" : "text-gray-900"
                  )}
                >
                  {milestone.title}
                  {extraInspectionNote}
                </p>
                <p className="text-[11px] text-gray-500 mt-0.5 leading-relaxed">
                  {milestone.description}
                </p>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="pt-2.5 border-t border-gray-200/80">
        <button
          type="button"
          onClick={() => setShowBreakdown((prev) => !prev)}
          className="flex w-full items-center justify-between text-left text-xs font-medium text-gray-600 hover:text-gray-900 transition-colors"
        >
          <span>
            {isOwner && !isAdmin
              ? "View seller payout summary"
              : "View payment summary"}
          </span>
          {showBreakdown ? (
            <ChevronUp className="h-3.5 w-3.5 text-gray-400" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
          )}
        </button>

        {showBreakdown && (
          <div className="mt-2.5 space-y-1.5 text-xs text-gray-600">
            {isAdmin ? (
              <>
                <div className="flex items-center justify-between">
                  <span>{journey.payerLabel} Total (incl. 7.5% VAT)</span>
                  <span className="font-semibold text-gray-900">
                    {formatPrice(split.total, currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>{journey.counterpartyLabel} Net Payout</span>
                  <span className="font-medium text-gray-900">
                    {formatPrice(split.vendorAmount, currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Platform & Settlement Fee</span>
                  <span className="font-medium text-gray-900">
                    {formatPrice(split.platformFee, currency)}
                  </span>
                </div>
              </>
            ) : isOwner ? (
              <>
                <div className="flex items-center justify-between">
                  <span>Listed Price</span>
                  <span className="font-medium text-gray-900">
                    {formatPrice(split.price, currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Service & Escrow Settlement Fee</span>
                  <span className="font-medium text-gray-700">
                    -{formatPrice(split.platformFee, currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-gray-200/80">
                  <span className="font-medium text-gray-800">
                    Your Net Payout
                  </span>
                  <span className="font-semibold text-gray-900">
                    {formatPrice(split.vendorAmount, currency)}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <span>Listed Price</span>
                  <span className="font-medium text-gray-900">
                    {formatPrice(split.price, currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>VAT (7.5%)</span>
                  <span className="font-medium text-gray-900">
                    {formatPrice(split.vat, currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Escrow Buyer Protection</span>
                  <span className="font-medium text-emerald-700">Included</span>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-gray-200/80">
                  <span className="font-medium text-gray-800">
                    Total Payable
                  </span>
                  <span className="font-semibold text-gray-900">
                    {formatPrice(split.total, currency)}
                  </span>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PropertyJourneyTracker;
