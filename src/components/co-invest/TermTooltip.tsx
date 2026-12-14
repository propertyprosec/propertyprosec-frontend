"use client";

import React, { useState } from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export const COINVEST_TERMS = {
  slot: "A single fractional unit of this co-investment offering. Buying slots gives you proportional ownership and a pro-rata share of returns.",
  pricePerSlot:
    "The cost of 1 co-ownership slot (Target Capital Raise divided by Total Slots).",
  ownershipShare:
    "Your percentage stake in the offering (Your Slots ÷ Total Slots × 100), which determines your share of rental payouts and sale proceeds.",
  targetRaise:
    "Total capital pooled from co-investors to acquire, develop, or refinance this property.",
  valuation:
    "Independent fair-market value of the property assessed by a certified estate surveyor/valuer.",
  vendorEquity:
    "Percentage of equity the sponsor/vendor retains in the property ('skin in the game'), aligning their interest with co-investors.",
  expectedRoi:
    "Projected return on invested capital based on expected rental yield and/or property value appreciation. Projections are estimates, not guaranteed fixed interest.",
  roiBasis:
    "Annualized (% p.a.) means the projected return rate per 12-month year. Total over Holding Period means cumulative return across the entire investment duration.",
  returnSource:
    "How returns are generated: Rental Income (cash flow from tenants/shortlets), Capital Appreciation (profit when the asset is sold), or Hybrid (both).",
  payoutSchedule:
    "How often net returns are distributed to co-owners — Monthly, Quarterly, Annually, or as a Lump Sum at Maturity/Exit.",
  holdingPeriod:
    "Expected lock-in duration (in months) that your capital stays invested before the property is sold, refinanced, or exits.",
  managementFee:
    "Annual percentage fee covering property management, maintenance coordination, accounting, and legal administration.",
  minFundingRule:
    "All-or-Nothing (100% or Full Refund) refunds buyers if the target isn't met by the deadline. Flexible / Sponsor Backstopped means the sponsor covers any unsold slots so the deal still closes.",
  legalStructure:
    "Legal arrangement protecting co-owners: SPV Shareholding (shares in a dedicated company holding title), Deed of Co-Ownership (registered joint ownership deed), or Trustee Managed (title held by a licensed trustee for investors).",
  titleDocument:
    "Official legal proof of ownership (e.g., Certificate of Occupancy, Governor's Consent, Registered Deed of Assignment, or Gazette/Excision).",
  titleVerified:
    "Confirms PropertySec's legal team reviewed the vendor's confidential title & survey documents against land registry records before opening the offering.",
  developmentStage:
    "Current physical state of the property: Completed (built & ready), Under Construction, Off-Plan (pre-construction), or Serviced/Bare Land.",
  fundingDeadline:
    "The final date buyers can subscribe to available slots before the funding round closes.",
  minMaxSlots:
    "The minimum and maximum number of co-ownership slots a single investor is allowed to hold in this offering.",
  projectedExitValue:
    "Estimated total payout at the end of the holding period (Your Invested Capital + Estimated Net Return) based on projected property performance.",
  exitStrategy:
    "How co-owners realize their principal and gains at maturity (e.g., open-market sale, developer buyback, or refinancing) and whether early slot transfers are permitted.",
  riskDisclosure:
    "Key market, construction, liquidity, or occupancy risks disclosed upfront so buyers can make an informed investment decision.",
  confidentialDocs:
    "Sensitive raw title deeds and survey coordinates are reviewed privately by PropertySec Legal to prevent title cloning fraud; buyers see the verification checklist and public brochure/agreements.",
} as const;

interface TermTooltipProps {
  text: string;
  className?: string;
  iconClassName?: string;
  side?: "top" | "right" | "bottom" | "left";
}

export function TermTooltip({
  text,
  className,
  iconClassName,
  side = "top",
}: TermTooltipProps) {
  const [open, setOpen] = useState(false);

  return (
    <TooltipPrimitive.Provider delayDuration={150}>
      <TooltipPrimitive.Root open={open} onOpenChange={setOpen}>
        <TooltipPrimitive.Trigger asChild>
          <button
            type="button"
            aria-label="Term explanation"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setOpen((prev) => !prev);
            }}
            className={cn(
              "inline-flex items-center justify-center rounded-full text-gray-400/80 hover:text-gray-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 transition-colors cursor-help align-middle",
              className
            )}
          >
            <HelpCircle className={cn("h-3.5 w-3.5", iconClassName)} />
          </button>
        </TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            side={side}
            sideOffset={6}
            collisionPadding={12}
            className="z-[120] max-w-xs rounded-xl border border-slate-200 bg-slate-900 px-3 py-2 text-[11px] leading-relaxed font-normal text-white shadow-lg animate-in fade-in-0 zoom-in-95"
          >
            {text}
            <TooltipPrimitive.Arrow className="fill-slate-900" />
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}

export function LabelWithTooltip({
  label,
  tooltip,
  className,
}: {
  label: React.ReactNode;
  tooltip: string;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      <span>{label}</span>
      <TermTooltip text={tooltip} />
    </span>
  );
}
