"use client";

import React, { useState, useTransition } from "react";
import {
  IAdminCategoryItem,
  IAllPlatformSettings,
  PropertyChannel,
} from "@/interface/admin";
import { updatePlatformSettingsAction } from "@/actions/admin-flexibility";
import { showToaster } from "@/lib/general";
import { formatPrice } from "@/lib/payment";
import CustomButton from "../buttons/CustomButton";
import TopHeading from "../misc/TopHeading";
import {
  Building,
  ClipboardCheck,
  HandCoins,
  Landmark,
  Percent,
  ShieldCheck,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { SelectField } from "@/components/ui/select-field";
import { Input } from "@/components/ui/input";

interface Props {
  initialSettings: IAllPlatformSettings;
  categories: IAdminCategoryItem[];
}

const CHANNEL_LABELS: Record<PropertyChannel, string> = {
  house_sale: "Property Sale (Houses / Commercial)",
  land_sale: "Land / Plot Sale",
  rent: "Rent & Shortlets",
  product: "Marketplace Products",
};

export default function PlatformSettingsConsole({
  initialSettings,
  categories,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<
    "escrow" | "inspection" | "commissions" | "loans" | "bank_details"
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
        <TopHeading title="Platform Rules, Fees & Monetization" />
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Configure escrow splits, VAT, inspection pricing, affiliate commissions, loan rules, and company bank details in real time.
        </p>
      </div>

      {/* Section Tabs */}
      <div className="inline-flex flex-wrap rounded-xl border border-gray-200 bg-white p-1 gap-1">
        {[
          { id: "escrow", label: "Escrow & VAT Splits", icon: ShieldCheck },
          { id: "inspection", label: "Inspection Pricing", icon: ClipboardCheck },
          { id: "commissions", label: "Affiliate Commissions", icon: Percent },
          { id: "loans", label: "Loan Tiers & Interest", icon: HandCoins },
          { id: "bank_details", label: "Invoice Bank Account", icon: Landmark },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id as any)}
            className={cn(
              "inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer transition-colors",
              activeTab === t.id
                ? "bg-primary text-white"
                : "text-gray-600 hover:text-gray-900"
            )}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
          </button>
        ))}
      </div>

      {/* 1. ESCROW & VAT */}
      {activeTab === "escrow" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {(Object.keys(CHANNEL_LABELS) as PropertyChannel[]).map(
              (channel) => {
                const rule = escrowState.channels[channel];
                const updateRule = (patch: Partial<typeof rule>) => {
                  setEscrowState({
                    channels: {
                      ...escrowState.channels,
                      [channel]: { ...rule, ...patch },
                    },
                  });
                };

                return (
                  <div
                    key={channel}
                    className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4 shadow-2xs"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-gray-900">
                        {CHANNEL_LABELS[channel]}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setPreviewChannel(channel)}
                        className={cn(
                          "text-[11px] font-semibold px-2.5 py-1 rounded-full cursor-pointer",
                          previewChannel === channel
                            ? "bg-primary/10 text-primary"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        )}
                      >
                        {previewChannel === channel
                          ? "Simulating"
                          : "Simulate Split"}
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                          VAT (%)
                        </label>
                        <Input
                          type="number"
                          min={0}
                          max={50}
                          step="0.1"
                          value={Math.round(rule.vatRate * 10000) / 100}
                          onChange={(e) =>
                            updateRule({
                              vatRate: Math.max(0, Number(e.target.value) / 100),
                            })
                          }
                          className="w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                          Platform Cut (%)
                        </label>
                        <Input
                          type="number"
                          min={0}
                          max={50}
                          step="0.1"
                          value={Math.round(rule.platformFeeRate * 10000) / 100}
                          onChange={(e) =>
                            updateRule({
                              platformFeeRate: Math.max(
                                0,
                                Number(e.target.value) / 100
                              ),
                            })
                          }
                          className="w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                          Affiliate Cut (%)
                        </label>
                        <Input
                          type="number"
                          min={0}
                          max={50}
                          step="0.1"
                          value={Math.round(rule.affiliateRate * 10000) / 100}
                          onChange={(e) =>
                            updateRule({
                              affiliateRate: Math.max(
                                0,
                                Number(e.target.value) / 100
                              ),
                            })
                          }
                          className="w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-100">
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                          Delivery Deadline (Days)
                        </label>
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
                          className="w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                          Buyer Auto-Release (Days)
                        </label>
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
                          className="w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm"
                        />
                      </div>
                    </div>
                  </div>
                );
              }
            )}
          </div>

          {/* Live Split Simulator */}
          <div className="rounded-2xl border border-primary/25 bg-primary/5 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-gray-900">
                Live Split Simulator on ₦1,000,000 Listing ({CHANNEL_LABELS[previewChannel]})
              </p>
              <span className="text-xs text-gray-500">
                Affiliate commission is paid out of PropertySec&apos;s platform fee
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              <div className="bg-white rounded-xl p-3 border border-gray-200">
                <p className="text-gray-500">Buyer Pays (+VAT)</p>
                <p className="text-sm font-bold text-gray-900 mt-0.5">
                  {formatPrice(simBuyerTotal)}
                </p>
              </div>
              <div className="bg-white rounded-xl p-3 border border-gray-200">
                <p className="text-gray-500">VAT Collected</p>
                <p className="text-sm font-bold text-gray-900 mt-0.5">
                  {formatPrice(simVat)}
                </p>
              </div>
              <div className="bg-white rounded-xl p-3 border border-gray-200">
                <p className="text-gray-500">Vendor Payout</p>
                <p className="text-sm font-bold text-emerald-700 mt-0.5">
                  {formatPrice(simVendorPayout)}
                </p>
              </div>
              <div className="bg-white rounded-xl p-3 border border-gray-200">
                <p className="text-gray-500">Affiliate Payout</p>
                <p className="text-sm font-bold text-purple-700 mt-0.5">
                  {formatPrice(simAffiliate)}
                </p>
              </div>
              <div className="bg-white rounded-xl p-3 border border-gray-200">
                <p className="text-gray-500">PropertySec Net</p>
                <p className="text-sm font-bold text-primary mt-0.5">
                  {formatPrice(simPlatformNet)}
                </p>
              </div>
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
              {isPending ? "Saving..." : "Save Escrow & VAT Rules"}
            </CustomButton>
          </div>
        </div>
      )}

      {/* 2. INSPECTION PRICING */}
      {activeTab === "inspection" && (
        <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-6 shadow-2xs">
          <div className="max-w-md">
            <label className="block text-sm font-bold text-gray-900 mb-1">
              Default Property Inspection Fee (NGN)
            </label>
            <p className="text-xs text-gray-500 mb-2">
              Enforced server-side during Paystack checkout unless overridden by a category or individual property.
            </p>
            <Input
              type="number"
              min={100}
              step={500}
              value={inspectionState.defaultFeeNgn}
              onChange={(e) =>
                setInspectionState({
                  ...inspectionState,
                  defaultFeeNgn: Math.max(100, Number(e.target.value) || 5000),
                })
              }
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-base font-semibold"
            />
          </div>

          {propertyCategories.length > 0 && (
            <div className="pt-4 border-t border-gray-100 space-y-3">
              <h3 className="text-sm font-bold text-gray-900">
                Per-Category Inspection Fee Overrides (Optional)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {propertyCategories.map((cat) => {
                  const val =
                    inspectionState.categoryOverrides?.[cat.id] ?? "";
                  return (
                    <div
                      key={cat.id}
                      className="rounded-xl border border-gray-200 bg-gray-50 p-3.5"
                    >
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        {cat.name} Properties
                      </label>
                      <Input
                        type="number"
                        min={0}
                        step={500}
                        placeholder={`Default (${formatPrice(inspectionState.defaultFeeNgn)})`}
                        value={val}
                        onChange={(e) => {
                          const nextOverrides = {
                            ...(inspectionState.categoryOverrides || {}),
                          };
                          if (!e.target.value || Number(e.target.value) <= 0) {
                            delete nextOverrides[cat.id];
                          } else {
                            nextOverrides[cat.id] = Number(e.target.value);
                          }
                          setInspectionState({
                            ...inspectionState,
                            categoryOverrides: nextOverrides,
                          });
                        }}
                        className="w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm"
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex justify-end">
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
        <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-6 shadow-2xs">
          <div>
            <h3 className="text-base font-bold text-gray-900">
              Default Affiliate Commission Rates
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Displayed on affiliate shop cards and applied when calculating expected affiliate commissions. (Individual category overrides can also be set in Categories & Catalog.)
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Property Sale Commission (%)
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
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Rent & Shortlet Commission (%)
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
                    rentShortletRate: Math.max(0, Number(e.target.value) / 100),
                  })
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Marketplace Product Commission (%)
              </label>
              <Input
                type="number"
                min={0}
                max={50}
                step="0.1"
                value={Math.round(commissionState.productRate * 10000) / 100}
                onChange={(e) =>
                  setCommissionState({
                    ...commissionState,
                    productRate: Math.max(0, Number(e.target.value) / 100),
                  })
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end">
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

      {/* 4. LOANS */}
      {activeTab === "loans" && (
        <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-6 shadow-2xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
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
                    interestRatePercent: Math.max(0, Number(e.target.value)),
                  })
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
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
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Minimum Amount (₦)
              </label>
              <Input
                type="number"
                min={500}
                step={1000}
                value={loanState.minAmount}
                onChange={(e) =>
                  setLoanState({
                    ...loanState,
                    minAmount: Math.max(500, Number(e.target.value)),
                  })
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Maximum Amount (₦)
              </label>
              <Input
                type="number"
                min={1000}
                step={5000}
                value={loanState.maxAmount}
                onChange={(e) =>
                  setLoanState({
                    ...loanState,
                    maxAmount: Math.max(1000, Number(e.target.value)),
                  })
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
            <label className="flex items-center gap-2.5 text-sm font-medium text-gray-800 cursor-pointer">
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

            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-gray-700">
                Disbursement Target:
              </span>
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
                className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium"
              >
                <option value="applicant">Applicant Bank Account</option>
                <option value="landlord">Landlord Bank Account</option>
              </SelectField>
            </div>
          </div>

          {/* Loan Amount Tiers */}
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Preset Loan Amount Tiers ({loanState.allowedAmounts.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {loanState.allowedAmounts.map((amt) => (
                <span
                  key={amt}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-semibold text-gray-800"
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
              <Input
                type="number"
                min={500}
                step={1000}
                placeholder="Add tier (e.g. 300000)"
                value={newLoanAmount}
                onChange={(e) => setNewLoanAmount(e.target.value)}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm flex-1"
              />
              <CustomButton
                type="button"
                variant="outline"
                className="w-auto px-3"
                onClick={() => {
                  const val = String(Math.floor(Number(newLoanAmount) || 0));
                  if (!val || val === "0") return;
                  if (!loanState.allowedAmounts.includes(val)) {
                    const next = [...loanState.allowedAmounts, val].sort(
                      (a, b) => Number(a) - Number(b)
                    );
                    setLoanState({
                      ...loanState,
                      allowedAmounts: next,
                      maxAmount: Math.max(loanState.maxAmount, Number(val)),
                    });
                  }
                  setNewLoanAmount("");
                }}
              >
                + Add Tier
              </CustomButton>
            </div>
          </div>

          {/* Loan Durations */}
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Allowed Repayment Durations ({loanState.allowedDurations.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {loanState.allowedDurations.map((dur) => (
                <span
                  key={dur}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-semibold text-gray-800"
                >
                  {dur}
                  <button
                    type="button"
                    onClick={() =>
                      setLoanState({
                        ...loanState,
                        allowedDurations: loanState.allowedDurations.filter(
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
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm flex-1"
              />
              <CustomButton
                type="button"
                variant="outline"
                className="w-auto px-3"
                onClick={() => {
                  const val = newLoanDuration.trim();
                  if (!val) return;
                  if (!loanState.allowedDurations.includes(val)) {
                    setLoanState({
                      ...loanState,
                      allowedDurations: [...loanState.allowedDurations, val],
                    });
                  }
                  setNewLoanDuration("");
                }}
              >
                + Add Duration
              </CustomButton>
            </div>
          </div>

          <div className="flex justify-end">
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

      {/* 5. BANK ACCOUNT DETAILS */}
      {activeTab === "bank_details" && (
        <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-5 shadow-2xs max-w-2xl">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
              <Building className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900">
                Corporate Bank Account for Manual Transfer Invoices
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Used automatically when generating downloadable PDF invoices for bank-transfer payments.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Bank Name
              </label>
              <Input
                type="text"
                value={bankState.bankName}
                onChange={(e) =>
                  setBankState({ ...bankState, bankName: e.target.value })
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Account Number
              </label>
              <Input
                type="text"
                value={bankState.accountNumber}
                onChange={(e) =>
                  setBankState({ ...bankState, accountNumber: e.target.value })
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Account Name
              </label>
              <Input
                type="text"
                value={bankState.accountName}
                onChange={(e) =>
                  setBankState({ ...bankState, accountName: e.target.value })
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end">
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
    </div>
  );
}
