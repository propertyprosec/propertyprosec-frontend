"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import CustomModal from "@/components/modal/CustomModal";
import CustomInput from "@/components/inputs/CustomInput";
import CustomButton from "@/components/buttons/CustomButton";
import { toast } from "@/components/ui/use-toast";
import { getPaymentCallbackUrl } from "@/constants/env";
import { initializeTransactionApi } from "@/services/payment.service";
import { ICoInvestmentProject } from "@/services/co-investment.service";
import { formatPrice } from "@/lib/payment";
import { formatDate } from "@/lib/date";
import { extractServerErrorMessage } from "@/lib/general";
import { ExternalLink, FileText, Minus, Plus } from "lucide-react";
import {
  COINVEST_TERMS,
  LabelWithTooltip,
} from "@/components/co-invest/TermTooltip";

interface Props {
  project: ICoInvestmentProject | null;
  onClose: () => void;
  token: string;
  initialSlots?: number;
}

export function formatEnumLabel(val?: string | null, fallback = "Not specified") {
  if (!val) return fallback;
  return val
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function computeProjectedReturn(
  principal: number,
  project: ICoInvestmentProject
): { estimatedGain: number | null; projectedTotal: number | null; basisLabel: string } {
  const roi =
    project.expectedRoiPercent !== null &&
    project.expectedRoiPercent !== undefined
      ? Number(project.expectedRoiPercent)
      : null;

  if (roi === null || !Number.isFinite(roi) || principal <= 0) {
    return { estimatedGain: null, projectedTotal: null, basisLabel: "" };
  }

  const months = Number(project.holdingPeriodMonths || 12);
  const isAnnualized = project.roiBasis !== "TOTAL_PERIOD";
  const effectiveFactor = isAnnualized ? (roi / 100) * (months / 12) : roi / 100;
  const gain = Math.round(principal * effectiveFactor * 100) / 100;

  return {
    estimatedGain: gain,
    projectedTotal: Math.round((principal + gain) * 100) / 100,
    basisLabel: isAnnualized
      ? `${roi}% p.a. (${months} mo)`
      : `${roi}% (${months} mo)`,
  };
}

export default function CoInvestCheckoutModal({
  project,
  onClose,
  token,
  initialSlots,
}: Props) {
  const router = useRouter();

  const bounds = useMemo(() => {
    if (!project) return { min: 1, max: 1 };
    const avail = Math.max(1, Number(project.availableSlots || 1));
    const min = Math.min(
      avail,
      Math.max(1, Number(project.minSlotsPerInvestor || 1))
    );
    const maxCap =
      project.maxSlotsPerInvestor && Number(project.maxSlotsPerInvestor) > 0
        ? Math.min(avail, Number(project.maxSlotsPerInvestor))
        : avail;
    return { min, max: Math.max(min, maxCap) };
  }, [project]);

  const [slotsToBuy, setSlotsToBuy] = useState<number>(bounds.min);
  const [acceptedTerms, setAcceptedTerms] = useState<boolean>(false);

  useEffect(() => {
    if (project) {
      const clamped = initialSlots
        ? Math.max(bounds.min, Math.min(bounds.max, initialSlots))
        : bounds.min;
      setSlotsToBuy(clamped);
      setAcceptedTerms(false);
    }
  }, [project, bounds.min, bounds.max, initialSlots]);

  const paystackMutation = useMutation({
    mutationFn: async () => {
      if (!project) throw new Error("No offering selected");
      if (!token) {
        router.push("/auth/login");
        throw new Error("Please sign in to invest.");
      }
      const amount =
        Math.round(Number(project.pricePerSlot) * slotsToBuy * 100) / 100;
      return initializeTransactionApi(token, {
        type: "co_investment",
        amount,
        callbackUrl: getPaymentCallbackUrl("co_investment"),
        metadata: {
          projectId: project.id,
          slots: slotsToBuy,
        },
      });
    },
    onSuccess: (res) => {
      if (res?.data?.authorization_url) {
        onClose();
        router.replace(res.data.authorization_url);
      } else {
        toast({
          title: "Payment Error",
          description: "Failed to initialize Paystack checkout.",
          variant: "destructive",
        });
      }
    },
    onError: (err) => {
      toast({
        title: "Payment Error",
        description:
          extractServerErrorMessage(err) || "Could not start payment.",
        variant: "destructive",
      });
    },
  });

  if (!project) return null;

  const totalCost =
    Math.round(Number(project.pricePerSlot) * slotsToBuy * 100) / 100;
  const ownershipPct = (
    (slotsToBuy / Math.max(1, Number(project.totalSlots || 1))) *
    100
  ).toFixed(2);
  const projection = computeProjectedReturn(totalCost, project);
  const publicDocs = (project.documents || []).filter(
    (d) => d.visibility === "public"
  );

  return (
    <CustomModal
      title="Co-Investment Checkout"
      isShown={!!project}
      setIsShown={(open) => {
        if (!open) onClose();
      }}
      contentClass="max-w-lg max-h-[90vh] overflow-y-auto"
    >
      <div className="space-y-4">
        {/* Summary Receipt Card */}
        <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-2.5 text-xs tabular-nums">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-semibold text-gray-900">
                {project.title}
              </p>
              <p className="text-gray-500 mt-0.5">
                Listed by {project.creator?.fullName || "Verified Sponsor"}
                {project.titleVerified ? " · Title Verified" : ""}
              </p>
            </div>
          </div>

          <div className="flex justify-between text-gray-600 pt-2 border-t border-gray-200">
            <span>
              Slots ({slotsToBuy} ×{" "}
              {formatPrice(project.pricePerSlot, project.currency)})
            </span>
            <span>{formatPrice(totalCost, project.currency)}</span>
          </div>

          <div className="flex justify-between text-gray-600">
            <span>Ownership Share</span>
            <span className="font-medium text-gray-900">{ownershipPct}%</span>
          </div>

          <div className="flex justify-between text-gray-600">
            <span>Holding & Payout</span>
            <span>
              {project.holdingPeriodMonths
                ? `${project.holdingPeriodMonths} mo`
                : "Flexible"}{" "}
              · {formatEnumLabel(project.payoutFrequency, "At Maturity")}
            </span>
          </div>

          {project.fundingDeadline && (
            <div className="flex justify-between text-gray-600">
              <span>Closing Date</span>
              <span>{formatDate(project.fundingDeadline)}</span>
            </div>
          )}

          {projection.estimatedGain !== null &&
            projection.projectedTotal !== null && (
              <div className="flex justify-between text-gray-600">
                <span>Est. Exit Value ({projection.basisLabel})</span>
                <span className="font-medium text-emerald-700">
                  {formatPrice(projection.projectedTotal, project.currency)}
                </span>
              </div>
            )}

          <div className="flex justify-between font-semibold text-gray-900 pt-2 border-t border-gray-200 text-sm">
            <span>Total Payable</span>
            <span>{formatPrice(totalCost, project.currency)}</span>
          </div>
        </div>

        {/* Slot Quantity Stepper */}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1.5">
            Number of Slots
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setSlotsToBuy((prev) => Math.max(bounds.min, prev - 1))
              }
              disabled={slotsToBuy <= bounds.min}
              aria-label="Decrease slots"
              className="h-10 w-10 rounded-lg border border-gray-300 bg-white flex items-center justify-center text-gray-700 hover:bg-gray-50 disabled:opacity-40 cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <CustomInput
              label="Number of Slots"
              hideLabel
              wrapperClassName="flex-1"
              type="number"
              min={bounds.min}
              max={bounds.max}
              value={String(slotsToBuy)}
              onChange={(e) => {
                const raw = Number(e.target.value) || bounds.min;
                setSlotsToBuy(Math.max(bounds.min, Math.min(bounds.max, raw)));
              }}
              className="text-center tabular-nums"
            />
            <button
              type="button"
              onClick={() =>
                setSlotsToBuy((prev) => Math.min(bounds.max, prev + 1))
              }
              disabled={slotsToBuy >= bounds.max}
              aria-label="Increase slots"
              className="h-10 w-10 rounded-lg border border-gray-300 bg-white flex items-center justify-center text-gray-700 hover:bg-gray-50 disabled:opacity-40 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[11px] text-gray-500 mt-1.5 tabular-nums">
            Minimum {bounds.min} · {project.availableSlots} of{" "}
            {project.totalSlots} available
          </p>
        </div>

        {publicDocs.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {publicDocs.map((doc) => (
              <a
                key={doc.id}
                href={doc.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:text-primary hover:border-gray-300 transition-colors"
              >
                <FileText className="h-3.5 w-3.5 text-gray-400" />
                <span>{doc.label}</span>
                <ExternalLink className="h-3 w-3 text-gray-400" />
              </a>
            ))}
          </div>
        )}

        <p className="text-xs text-gray-500 leading-relaxed">
          Projected returns are estimates based on property valuation and market
          assumptions, not guaranteed fixed deposits.{" "}
          {project.minimumFundingRule === "FLEXIBLE"
            ? "This offering closes on schedule with sponsor backstop."
            : "If the funding target is not reached by the closing deadline, your payment is refunded."}
        </p>

        <label className="flex cursor-pointer items-start gap-2.5 text-xs text-gray-600">
          <input
            type="checkbox"
            checked={acceptedTerms}
            onChange={(e) => setAcceptedTerms(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-primary"
          />
          <span>
            I confirm that I have reviewed the property details, holding period,
            exit terms, and risk notes, and I agree to pay{" "}
            {formatPrice(totalCost, project.currency)} for {slotsToBuy} slot(s).
          </span>
        </label>

        <div className="flex justify-end gap-3 pt-2">
          <CustomButton type="button" variant="secondary" onClick={onClose}>
            Cancel
          </CustomButton>
          <CustomButton
            type="button"
            disabled={!acceptedTerms || paystackMutation.isPending}
            loading={paystackMutation.isPending}
            onClick={() => paystackMutation.mutate()}
          >
            Pay with Paystack
          </CustomButton>
        </div>
      </div>
    </CustomModal>
  );
}
