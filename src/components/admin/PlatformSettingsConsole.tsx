"use client";

import React, { useState, useTransition } from "react";
import {
  IAdminCategoryItem,
  IAdminLocationCountry,
  IAdminLocationState,
  IAllPlatformSettings,
  PropertyChannel,
} from "@/interface/admin";
import LocationsManager from "./LocationsManager";
import { updatePlatformSettingsAction } from "@/actions/admin-flexibility";
import { showToaster } from "@/lib/general";
import { formatPrice } from "@/lib/payment";
import CustomButton from "../buttons/CustomButton";
import TopHeading from "../misc/TopHeading";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { SelectField } from "@/components/ui/select-field";
import { Input } from "@/components/ui/input";
import PriceInput from "@/components/inputs/PriceInput";

interface Props {
  initialSettings: IAllPlatformSettings;
  categories: IAdminCategoryItem[];
  states?: IAdminLocationState[];
  countries?: IAdminLocationCountry[];
}

const CHANNEL_LABELS: Record<PropertyChannel, string> = {
  house_sale: "Residential & Commercial Sales",
  land_sale: "Land Sales",
  rent: "Rent & Shortlets",
  product: "Marketplace Products",
};

const SETTINGS_TABS = [
  { id: "escrow", label: "Escrow & VAT" },
  { id: "inspection", label: "Inspection Pricing" },
  { id: "commissions", label: "Affiliate Commissions" },
  { id: "loans", label: "Loans & Interest" },
  { id: "bank_details", label: "Invoice Bank Account" },
  { id: "locations", label: "States & Cities" },
] as const;

export default function PlatformSettingsConsole({
  initialSettings,
  categories,
  states = [],
  countries = [],
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<
    | "escrow"
    | "inspection"
    | "commissions"
    | "loans"
    | "bank_details"
    | "locations"
  >("escrow");

  const [escrowState, setEscrowState] = useState(initialSettings.escrow);
  const [previewChannel, setPreviewChannel] =
    useState<PropertyChannel>("house_sale");
  const [inspectionState, setInspectionState] = useState(
    initialSettings.inspection
  );
  const [commissionState, setCommissionState] = useState(
    initialSettings.commissions
  );
  const [loanState, setLoanState] = useState(initialSettings.loans);
  const [newLoanAmount, setNewLoanAmount] = useState("");
  const [newLoanDuration, setNewLoanDuration] = useState("");
  const [bankState, setBankState] = useState(initialSettings.bank_details);

  const saveSection = (
    section: "escrow" | "inspection" | "commissions" | "loans" | "bank_details",
    payload: Record<string, any>
  ) => {
    startTransition(async () => {
      const res: any = await updatePlatformSettingsAction(section, payload);
      if (res?.success === false || res?.requestFail) {
        showToaster(res?.message || "Failed to update settings", "destructive");
        return;
      }
      showToaster("Platform configuration saved!", "success");
      router.refresh();
    });
  };

  // Live ₦1,000,000 simulation for selected escrow channel
  const sampleBase = 1_000_000;
  const simRule = escrowState.channels[previewChannel];
  const simVat = Math.round(sampleBase * simRule.vatRate);
  const simBuyerTotal = sampleBase + simVat;
  const simPlatformGross = Math.round(sampleBase * simRule.platformFeeRate);
  const simAffiliate = Math.round(sampleBase * simRule.affiliateRate);
  const simPlatformNet = simPlatformGross - simAffiliate;
  const simVendorPayout = sampleBase - simPlatformGross;

  const propertyCategories = categories.filter((c) => c.type === "property");

  return (
    <div className="space-y-6">
      <div>
        <TopHeading title="Platform Settings" />
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Configure escrow splits, VAT, inspection pricing, affiliate commissions, loan rules, and invoice bank details.
        </p>
      </div>

      {/* Unified Section Surface */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50 flex flex-wrap items-center gap-1">
          {SETTINGS_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors",
                activeTab === t.id
                  ? "bg-primary text-white shadow-2xs"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* 1. ESCROW & VAT MATRIX */}
        {activeTab === "escrow" && (
          <div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50/80 text-[11px] font-medium uppercase tracking-wider text-gray-500">
                    <th className="py-3 px-4">Channel</th>
                    <th className="py-3 px-3">VAT (%)</th>
                    <th className="py-3 px-3">Platform (%)</th>
                    <th className="py-3 px-3">Affiliate (%)</th>
                    <th className="py-3 px-3">Delivery (Days)</th>
                    <th className="py-3 px-3">Auto-Release (Days)</th>
                    <th className="py-3 px-4 text-right">Simulate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {(Object.keys(CHANNEL_LABELS) as PropertyChannel[]).map(
                    (channel) => {
                      const rule = escrowState.channels[channel];
                      const isSimulating = previewChannel === channel;
                      const updateRule = (patch: Partial<typeof rule>) => {
                        setEscrowState({
                          channels: {
                            ...escrowState.channels,
                            [channel]: { ...rule, ...patch },
                          },
                        });
                      };

                      return (
                        <tr
                          key={channel}
                          className={cn(
                            "hover:bg-gray-50/60",
                            isSimulating && "bg-primary/[0.02]"
                          )}
                        >
                          <td className="py-3.5 px-4 font-medium text-gray-900 whitespace-nowrap">
                            {CHANNEL_LABELS[channel]}
                          </td>
                          <td className="py-3.5 px-3">
                            <Input
                              type="number"
                              min={0}
                              max={50}
                              step="0.1"
                              value={Math.round(rule.vatRate * 10000) / 100}
                              onChange={(e) =>
                                updateRule({
                                  vatRate: Math.max(
                                    0,
                                    Number(e.target.value) / 100
                                  ),
                                })
                              }
                              className="h-9 w-24 rounded-lg border border-gray-300 px-2.5 text-sm tabular-nums"
                            />
                          </td>
                          <td className="py-3.5 px-3">
                            <Input
                              type="number"
                              min={0}
                              max={50}
                              step="0.1"
                              value={
                                Math.round(rule.platformFeeRate * 10000) / 100
                              }
                              onChange={(e) =>
                                updateRule({
                                  platformFeeRate: Math.max(
                                    0,
                                    Number(e.target.value) / 100
                                  ),
                                })
                              }
                              className="h-9 w-24 rounded-lg border border-gray-300 px-2.5 text-sm tabular-nums"
                            />
                          </td>
                          <td className="py-3.5 px-3">
                            <Input
                              type="number"
                              min={0}
                              max={50}
                              step="0.1"
                              value={
                                Math.round(rule.affiliateRate * 10000) / 100
                              }
                              onChange={(e) =>
                                updateRule({
                                  affiliateRate: Math.max(
                                    0,
                                    Number(e.target.value) / 100
                                  ),
                                })
                              }
                              className="h-9 w-24 rounded-lg border border-gray-300 px-2.5 text-sm tabular-nums"
                            />
                          </td>
                          <td className="py-3.5 px-3">
                            <Input
                              type="number"
                              min={1}
                              max={90}
                              value={rule.deliveryDays}
                              onChange={(e) =>
                                updateRule({
                                  deliveryDays: Math.max(
                                    1,
                                    Math.floor(Number(e.target.value) || 7)
                                  ),
                                })
                              }
                              className="h-9 w-24 rounded-lg border border-gray-300 px-2.5 text-sm tabular-nums"
                            />
                          </td>
                          <td className="py-3.5 px-3">
                            <Input
                              type="number"
                              min={1}
                              max={30}
                              value={rule.feedbackDays}
                              onChange={(e) =>
                                updateRule({
                                  feedbackDays: Math.max(
                                    1,
                                    Math.floor(Number(e.target.value) || 3)
                                  ),
                                })
                              }
                              className="h-9 w-24 rounded-lg border border-gray-300 px-2.5 text-sm tabular-nums"
                            />
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setPreviewChannel(channel)}
                              className={cn(
                                "rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors",
                                isSimulating
                                  ? "bg-primary/10 text-primary"
                                  : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                              )}
                            >
                              {isSimulating ? "Simulating" : "Simulate"}
                            </button>
                          </td>
                        </tr>
                      );
                    }
                  )}
                </tbody>
              </table>
            </div>

            {/* Single-Row Split Ledger + Save Footer */}
            <div className="border-t border-gray-200 bg-gray-50/70 px-6 py-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-gray-700">
                  Split Preview on ₦1,000,000 ({CHANNEL_LABELS[previewChannel]})
                </span>
                <span className="text-gray-500">
                  Affiliate commission is deducted from PropertySec&apos;s platform fee
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-gray-200 rounded-lg border border-gray-200 bg-white overflow-hidden text-xs tabular-nums">
                <div className="p-3">
                  <p className="text-gray-500">Buyer Total</p>
                  <p className="font-semibold text-gray-900 mt-0.5 text-sm">
                    {formatPrice(simBuyerTotal)}
                  </p>
                </div>
                <div className="p-3">
                  <p className="text-gray-500">VAT</p>
                  <p className="font-semibold text-gray-900 mt-0.5 text-sm">
                    {formatPrice(simVat)}
                  </p>
                </div>
                <div className="p-3">
                  <p className="text-gray-500">Vendor Payout</p>
                  <p className="font-semibold text-emerald-700 mt-0.5 text-sm">
                    {formatPrice(simVendorPayout)}
                  </p>
                </div>
                <div className="p-3">
                  <p className="text-gray-500">Affiliate Share</p>
                  <p className="font-semibold text-gray-900 mt-0.5 text-sm">
                    {formatPrice(simAffiliate)}
                  </p>
                </div>
                <div className="p-3">
                  <p className="text-gray-500">PropertySec Net</p>
                  <p className="font-semibold text-primary mt-0.5 text-sm">
                    {formatPrice(simPlatformNet)}
                  </p>
                </div>
              </div>

              <div className="flex justify-end">
                <CustomButton
                  type="button"
                  variant="primary"
                  disabled={isPending}
                  className="w-auto px-6"
                  onClick={() => saveSection("escrow", escrowState)}
                >
                  {isPending ? "Saving..." : "Save Rules"}
                </CustomButton>
              </div>
            </div>
          </div>
        )}

        {/* 2. INSPECTION PRICING */}
        {activeTab === "inspection" && (
          <div className="divide-y divide-gray-100">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6">
              <div className="md:col-span-4 space-y-1">
                <h3 className="text-sm font-semibold text-gray-900">
                  Default Inspection Fee
                </h3>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Enforced server-side during Paystack checkout unless overridden by a category or property.
                </p>
              </div>
              <div className="md:col-span-8 max-w-xs">
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                  Fee Amount (NGN)
                </label>
                <PriceInput
                  value={inspectionState.defaultFeeNgn}
                  onValueChange={(val) =>
                    setInspectionState({
                      ...inspectionState,
                      defaultFeeNgn: val ? Number(val) : 0,
                    })
                  }
                  onBlur={() => {
                    if (inspectionState.defaultFeeNgn < 100) {
                      setInspectionState({
                        ...inspectionState,
                        defaultFeeNgn: 100,
                      });
                    }
                  }}
                  className="h-10 rounded-lg border border-gray-300 px-3 text-sm font-medium tabular-nums"
                />
              </div>
            </div>

            {propertyCategories.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6">
                <div className="md:col-span-4 space-y-1">
                  <h3 className="text-sm font-semibold text-gray-900">
                    Category Overrides
                  </h3>
                  <p className="text-xs text-gray-500 leading-relaxed">
                    Leave blank to inherit the global inspection fee.
                  </p>
                </div>
                <div className="md:col-span-8">
                  <div className="rounded-lg border border-gray-200 divide-y divide-gray-100">
                    {propertyCategories.map((cat) => {
                      const val =
                        inspectionState.categoryOverrides?.[cat.id] ?? "";
                      return (
                        <div
                          key={cat.id}
                          className="flex items-center justify-between gap-4 px-4 py-3"
                        >
                          <span className="text-sm font-medium text-gray-800">
                            {cat.name}
                          </span>
                          <PriceInput
                            placeholder={`Default (${formatPrice(inspectionState.defaultFeeNgn)})`}
                            value={val}
                            onValueChange={(rawVal) => {
                              const nextOverrides = {
                                ...(inspectionState.categoryOverrides || {}),
                              };
                              if (!rawVal || Number(rawVal) <= 0) {
                                delete nextOverrides[cat.id];
                              } else {
                                nextOverrides[cat.id] = Number(rawVal);
                              }
                              setInspectionState({
                                ...inspectionState,
                                categoryOverrides: nextOverrides,
                              });
                            }}
                            className="w-44 h-9 rounded-lg border border-gray-300 px-3 text-sm tabular-nums"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            <div className="bg-gray-50/70 px-6 py-4 flex justify-end">
              <CustomButton
                type="button"
                variant="primary"
                disabled={isPending}
                className="w-auto px-6"
                onClick={() => saveSection("inspection", inspectionState)}
              >
                {isPending ? "Saving..." : "Save Inspection Fees"}
              </CustomButton>
            </div>
          </div>
        )}

        {/* 3. AFFILIATE COMMISSIONS */}
        {activeTab === "commissions" && (
          <div className="divide-y divide-gray-100">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6">
              <div className="md:col-span-4 space-y-1">
                <h3 className="text-sm font-semibold text-gray-900">
                  Default Commission Rates
                </h3>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Shown on affiliate shop cards and used to calculate referral payouts. Per-category overrides can be set in Categories.
                </p>
              </div>
              <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    Property Sale (%)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={50}
                    step="0.1"
                    value={Math.round(commissionState.saleRate * 10000) / 100}
                    onChange={(e) =>
                      setCommissionState({
                        ...commissionState,
                        saleRate: Math.max(0, Number(e.target.value) / 100),
                      })
                    }
                    className="h-10 rounded-lg border border-gray-300 px-3 text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    Rent & Shortlets (%)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={50}
                    step="0.1"
                    value={
                      Math.round(commissionState.rentShortletRate * 10000) / 100
                    }
                    onChange={(e) =>
                      setCommissionState({
                        ...commissionState,
                        rentShortletRate: Math.max(
                          0,
                          Number(e.target.value) / 100
                        ),
                      })
                    }
                    className="h-10 rounded-lg border border-gray-300 px-3 text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    Marketplace Products (%)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={50}
                    step="0.1"
                    value={
                      Math.round(commissionState.productRate * 10000) / 100
                    }
                    onChange={(e) =>
                      setCommissionState({
                        ...commissionState,
                        productRate: Math.max(0, Number(e.target.value) / 100),
                      })
                    }
                    className="h-10 rounded-lg border border-gray-300 px-3 text-sm tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div className="bg-gray-50/70 px-6 py-4 flex justify-end">
              <CustomButton
                type="button"
                variant="primary"
                disabled={isPending}
                className="w-auto px-6"
                onClick={() => saveSection("commissions", commissionState)}
              >
                {isPending ? "Saving..." : "Save Commission Rates"}
              </CustomButton>
            </div>
          </div>
        )}

        {/* 4. LOANS & INTEREST */}
        {activeTab === "loans" && (
          <div className="divide-y divide-gray-100">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6">
              <div className="md:col-span-4 space-y-1">
                <h3 className="text-sm font-semibold text-gray-900">
                  Rates & Limits
                </h3>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Interest, overdue penalties, and principal bounds for new loan applications.
                </p>
              </div>
              <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    Interest Rate (%)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    step="0.5"
                    value={loanState.interestRatePercent}
                    onChange={(e) =>
                      setLoanState({
                        ...loanState,
                        interestRatePercent: Math.max(
                          0,
                          Number(e.target.value)
                        ),
                      })
                    }
                    className="h-10 rounded-lg border border-gray-300 px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    Monthly Overdue Penalty (%)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={50}
                    step="0.5"
                    value={loanState.penaltyRatePercent ?? 2}
                    onChange={(e) =>
                      setLoanState({
                        ...loanState,
                        penaltyRatePercent: Math.max(0, Number(e.target.value)),
                      })
                    }
                    className="h-10 rounded-lg border border-gray-300 px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    Minimum Amount (₦)
                  </label>
                  <PriceInput
                    value={loanState.minAmount}
                    onValueChange={(val) =>
                      setLoanState({
                        ...loanState,
                        minAmount: val ? Number(val) : 0,
                      })
                    }
                    onBlur={() => {
                      if (loanState.minAmount < 500) {
                        setLoanState({
                          ...loanState,
                          minAmount: 500,
                        });
                      }
                    }}
                    className="h-10 rounded-lg border border-gray-300 px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    Maximum Amount (₦)
                  </label>
                  <PriceInput
                    value={loanState.maxAmount}
                    onValueChange={(val) =>
                      setLoanState({
                        ...loanState,
                        maxAmount: val ? Number(val) : 0,
                      })
                    }
                    onBlur={() => {
                      if (loanState.maxAmount < 1000) {
                        setLoanState({
                          ...loanState,
                          maxAmount: 1000,
                        });
                      }
                    }}
                    className="h-10 rounded-lg border border-gray-300 px-3 text-sm tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6">
              <div className="md:col-span-4 space-y-1">
                <h3 className="text-sm font-semibold text-gray-900">
                  Application Flow
                </h3>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Control wizard length and where approved funds are disbursed.
                </p>
              </div>
              <div className="md:col-span-8 space-y-4">
                <label className="flex items-center gap-2.5 text-sm text-gray-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={loanState.simplifiedMode}
                    onChange={(e) =>
                      setLoanState({
                        ...loanState,
                        simplifiedMode: e.target.checked,
                      })
                    }
                    className="rounded border-gray-300"
                  />
                  <span>
                    Simplified 3-Step Application Flow (uncheck for full 6-step verification)
                  </span>
                </label>

                <div className="max-w-xs">
                  <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    Disbursement Destination
                  </label>
                  <SelectField
                    value={loanState.disbursementTarget}
                    onChange={(e) =>
                      setLoanState({
                        ...loanState,
                        disbursementTarget: e.target.value as
                          | "applicant"
                          | "landlord",
                      })
                    }
                    className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm"
                  >
                    <option value="applicant">Applicant Bank Account</option>
                    <option value="landlord">Landlord Bank Account</option>
                  </SelectField>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6">
              <div className="md:col-span-4 space-y-1">
                <h3 className="text-sm font-semibold text-gray-900">
                  Amount Tiers & Durations
                </h3>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Preset loan amounts and repayment durations selectable by borrowers.
                </p>
              </div>
              <div className="md:col-span-8 space-y-6">
                <div className="space-y-3">
                  <p className="text-xs font-medium text-gray-700">
                    Amount Tiers ({loanState.allowedAmounts.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {loanState.allowedAmounts.map((amt) => (
                      <span
                        key={amt}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-gray-800 tabular-nums"
                      >
                        {formatPrice(amt)}
                        <button
                          type="button"
                          onClick={() =>
                            setLoanState({
                              ...loanState,
                              allowedAmounts: loanState.allowedAmounts.filter(
                                (x) => x !== amt
                              ),
                            })
                          }
                          className="text-gray-400 hover:text-red-600 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2 max-w-sm">
                    <PriceInput
                      placeholder="Add tier (e.g. ₦300,000)"
                      value={newLoanAmount}
                      onValueChange={setNewLoanAmount}
                      className="h-9 rounded-lg border border-gray-300 px-3 text-sm flex-1 tabular-nums"
                    />
                    <CustomButton
                      type="button"
                      variant="outline"
                      className="w-auto px-3 h-9 text-xs"
                      onClick={() => {
                        const val = String(
                          Math.floor(Number(newLoanAmount) || 0)
                        );
                        if (!val || val === "0") return;
                        if (!loanState.allowedAmounts.includes(val)) {
                          const next = [...loanState.allowedAmounts, val].sort(
                            (a, b) => Number(a) - Number(b)
                          );
                          setLoanState({
                            ...loanState,
                            allowedAmounts: next,
                            maxAmount: Math.max(
                              loanState.maxAmount,
                              Number(val)
                            ),
                          });
                        }
                        setNewLoanAmount("");
                      }}
                    >
                      + Add Tier
                    </CustomButton>
                  </div>
                </div>

                <div className="space-y-3 pt-4 border-t border-gray-100">
                  <p className="text-xs font-medium text-gray-700">
                    Repayment Durations ({loanState.allowedDurations.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {loanState.allowedDurations.map((dur) => (
                      <span
                        key={dur}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-gray-800"
                      >
                        {dur}
                        <button
                          type="button"
                          onClick={() =>
                            setLoanState({
                              ...loanState,
                              allowedDurations:
                                loanState.allowedDurations.filter(
                                  (x) => x !== dur
                                ),
                            })
                          }
                          className="text-gray-400 hover:text-red-600 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2 max-w-sm">
                    <Input
                      type="text"
                      placeholder="e.g. 9 months, 18 months"
                      value={newLoanDuration}
                      onChange={(e) => setNewLoanDuration(e.target.value)}
                      className="h-9 rounded-lg border border-gray-300 px-3 text-sm flex-1"
                    />
                    <CustomButton
                      type="button"
                      variant="outline"
                      className="w-auto px-3 h-9 text-xs"
                      onClick={() => {
                        const val = newLoanDuration.trim();
                        if (!val) return;
                        if (!loanState.allowedDurations.includes(val)) {
                          setLoanState({
                            ...loanState,
                            allowedDurations: [
                              ...loanState.allowedDurations,
                              val,
                            ],
                          });
                        }
                        setNewLoanDuration("");
                      }}
                    >
                      + Add Duration
                    </CustomButton>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-gray-50/70 px-6 py-4 flex justify-end">
              <CustomButton
                type="button"
                variant="primary"
                disabled={isPending}
                className="w-auto px-6"
                onClick={() => saveSection("loans", loanState)}
              >
                {isPending ? "Saving..." : "Save Loan Configuration"}
              </CustomButton>
            </div>
          </div>
        )}

        {/* 5. INVOICE BANK ACCOUNT */}
        {activeTab === "bank_details" && (
          <div className="divide-y divide-gray-100">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6">
              <div className="md:col-span-4 space-y-1">
                <h3 className="text-sm font-semibold text-gray-900">
                  Corporate Bank Account
                </h3>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Printed automatically on downloadable PDF invoices for manual bank-transfer payments.
                </p>
              </div>
              <div className="md:col-span-8 max-w-md space-y-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    Bank Name
                  </label>
                  <Input
                    type="text"
                    value={bankState.bankName}
                    onChange={(e) =>
                      setBankState({ ...bankState, bankName: e.target.value })
                    }
                    className="h-10 rounded-lg border border-gray-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    Account Number
                  </label>
                  <Input
                    type="text"
                    value={bankState.accountNumber}
                    onChange={(e) =>
                      setBankState({
                        ...bankState,
                        accountNumber: e.target.value,
                      })
                    }
                    className="h-10 rounded-lg border border-gray-300 px-3 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1.5">
                    Account Name
                  </label>
                  <Input
                    type="text"
                    value={bankState.accountName}
                    onChange={(e) =>
                      setBankState({
                        ...bankState,
                        accountName: e.target.value,
                      })
                    }
                    className="h-10 rounded-lg border border-gray-300 px-3 text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="bg-gray-50/70 px-6 py-4 flex justify-end">
              <CustomButton
                type="button"
                variant="primary"
                disabled={isPending}
                className="w-auto px-6"
                onClick={() => saveSection("bank_details", bankState)}
              >
                {isPending ? "Saving..." : "Save Bank Account"}
              </CustomButton>
            </div>
          </div>
        )}

        {/* 6. CUSTOM STATES & CITIES */}
        {activeTab === "locations" && (
          <LocationsManager initialStates={states} countries={countries} />
        )}
      </div>
    </div>
  );
}
