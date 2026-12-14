"use client";

import React, { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import CustomModal from "@/components/modal/CustomModal";
import CustomInput from "@/components/inputs/CustomInput";
import TextArea from "@/components/inputs/TextArea";
import CustomButton from "@/components/buttons/CustomButton";
import { SelectField } from "@/components/ui/select-field";
import { toast } from "@/components/ui/use-toast";
import { extractServerErrorMessage } from "@/lib/general";
import { formatPrice } from "@/lib/payment";
import { fetchMyProperties } from "@/services/properties.service";
import {
  CoInvestmentDevelopmentStage,
  CoInvestmentLegalStructure,
  CoInvestmentPayoutFrequency,
  CoInvestmentReturnType,
  CoInvestmentRoiBasis,
  createCoInvestmentProject,
} from "@/services/co-investment.service";
import { CheckCircle2, ImagePlus } from "lucide-react";
import {
  COINVEST_TERMS,
  LabelWithTooltip,
  TermTooltip,
} from "@/components/co-invest/TermTooltip";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  token: string;
  isAdmin?: boolean;
  onSuccess: () => void;
}

const STEPS = [
  "1. Property & Media",
  "2. Financials & Slots",
  "3. Returns & Exit Terms",
  "4. Verification Docs",
] as const;

const TITLE_TYPES = [
  "Certificate of Occupancy (C of O)",
  "Governor's Consent",
  "Registered Deed of Assignment",
  "Gazette / Excision",
  "Land Certificate",
  "Other Registered Title",
];

export default function CreateCoInvestmentModal({
  isOpen,
  onClose,
  token,
  isAdmin = false,
  onSuccess,
}: Props) {
  const [step, setStep] = useState<number>(0);

  // Step 1: Asset & Property
  const [propertyId, setPropertyId] = useState("");
  const [title, setTitle] = useState("");
  const [propertyType, setPropertyType] = useState("Residential");
  const [developmentStage, setDevelopmentStage] =
    useState<CoInvestmentDevelopmentStage>("COMPLETED");
  const [location, setLocation] = useState("");
  const [fullAddress, setFullAddress] = useState("");
  const [description, setDescription] = useState("");
  const [imageFiles, setImageFiles] = useState<File[]>([]);

  // Step 2: Financials & Slots
  const [propertyValuation, setPropertyValuation] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [vendorEquityPercent, setVendorEquityPercent] = useState("");
  const [totalSlots, setTotalSlots] = useState("");
  const [minSlotsPerInvestor, setMinSlotsPerInvestor] = useState("1");
  const [maxSlotsPerInvestor, setMaxSlotsPerInvestor] = useState("");
  const [fundingDeadline, setFundingDeadline] = useState("");
  const [minimumFundingRule, setMinimumFundingRule] = useState<
    "ALL_OR_NOTHING" | "FLEXIBLE"
  >("ALL_OR_NOTHING");

  // Step 3: Returns, Governance & Risk
  const [returnType, setReturnType] =
    useState<CoInvestmentReturnType>("HYBRID");
  const [expectedRoiPercent, setExpectedRoiPercent] = useState("");
  const [roiBasis, setRoiBasis] =
    useState<CoInvestmentRoiBasis>("ANNUALIZED");
  const [payoutFrequency, setPayoutFrequency] =
    useState<CoInvestmentPayoutFrequency>("ANNUALLY");
  const [holdingPeriodMonths, setHoldingPeriodMonths] = useState("12");
  const [managementFeePercent, setManagementFeePercent] = useState("");
  const [legalStructure, setLegalStructure] =
    useState<CoInvestmentLegalStructure>("SPV_SHAREHOLDING");
  const [exitStrategy, setExitStrategy] = useState("");
  const [riskDisclosure, setRiskDisclosure] = useState("");

  // Step 4: Documents
  const [titleDocumentType, setTitleDocumentType] = useState(TITLE_TYPES[0]);
  const [titleDocumentFile, setTitleDocumentFile] = useState<File | null>(null);
  const [surveyPlanFile, setSurveyPlanFile] = useState<File | null>(null);
  const [valuationReportFile, setValuationReportFile] = useState<File | null>(
    null
  );
  const [buildingPermitFile, setBuildingPermitFile] = useState<File | null>(
    null
  );
  const [brochureFile, setBrochureFile] = useState<File | null>(null);
  const [agreementFile, setAgreementFile] = useState<File | null>(null);

  const { data: myPropsRes } = useQuery({
    queryKey: ["my-properties-for-coinvest", token],
    queryFn: () => fetchMyProperties(token, { limit: 50 }, { cache: "no-store" }),
    enabled: isOpen && !!token,
  });

  const myProperties = myPropsRes?.data?.data || [];

  const computedPricePerSlot = useMemo(() => {
    const tgt = Number(targetAmount);
    const slots = Math.floor(Number(totalSlots));
    if (tgt > 0 && slots >= 2) {
      return Math.round((tgt / slots) * 100) / 100;
    }
    return 0;
  }, [targetAmount, totalSlots]);

  const handleSelectLinkedProperty = (selectedId: string) => {
    setPropertyId(selectedId);
    if (!selectedId) return;
    const found = myProperties.find((p: any) => p.id === selectedId);
    if (!found) return;

    if (!title.trim() && found.title) setTitle(found.title);
    if (!fullAddress.trim() && found.address) setFullAddress(found.address);
    if (!location.trim() && found.address) setLocation(found.address);
    if (!description.trim() && found.description)
      setDescription(found.description);
    if (found.type) setPropertyType(String(found.type));
    if (!propertyValuation && found.price)
      setPropertyValuation(String(found.price));
  };

  const resetForm = () => {
    setStep(0);
    setPropertyId("");
    setTitle("");
    setPropertyType("Residential");
    setDevelopmentStage("COMPLETED");
    setLocation("");
    setFullAddress("");
    setDescription("");
    setImageFiles([]);
    setPropertyValuation("");
    setTargetAmount("");
    setVendorEquityPercent("");
    setTotalSlots("");
    setMinSlotsPerInvestor("1");
    setMaxSlotsPerInvestor("");
    setFundingDeadline("");
    setMinimumFundingRule("ALL_OR_NOTHING");
    setReturnType("HYBRID");
    setExpectedRoiPercent("");
    setRoiBasis("ANNUALIZED");
    setPayoutFrequency("ANNUALLY");
    setHoldingPeriodMonths("12");
    setManagementFeePercent("");
    setLegalStructure("SPV_SHAREHOLDING");
    setExitStrategy("");
    setRiskDisclosure("");
    setTitleDocumentType(TITLE_TYPES[0]);
    setTitleDocumentFile(null);
    setSurveyPlanFile(null);
    setValuationReportFile(null);
    setBuildingPermitFile(null);
    setBrochureFile(null);
    setAgreementFile(null);
  };

  const validateStep = (idx: number): boolean => {
    if (idx === 0) {
      if (
        title.trim().length < 3 ||
        location.trim().length < 2 ||
        description.trim().length < 20
      ) {
        toast({
          title: "Missing Property Details",
          description:
            "Please enter a project title, city/neighborhood, and a detailed description (at least 20 characters).",
          variant: "destructive",
        });
        return false;
      }
      if (!propertyId && imageFiles.length === 0) {
        toast({
          title: "Property Photos Recommended",
          description:
            "Please upload at least one property photo (or link an existing property listing) so buyers can inspect the asset.",
          variant: "destructive",
        });
        return false;
      }
    }

    if (idx === 1) {
      const tgt = Number(targetAmount);
      const slots = Math.floor(Number(totalSlots));
      const minS = Math.floor(Number(minSlotsPerInvestor || 1));
      const maxS = maxSlotsPerInvestor
        ? Math.floor(Number(maxSlotsPerInvestor))
        : null;

      if (!Number.isFinite(tgt) || tgt <= 0 || !Number.isFinite(slots) || slots < 2) {
        toast({
          title: "Invalid Financial Structure",
          description:
            "Enter a positive Target Raise amount and at least 2 total co-ownership slots.",
          variant: "destructive",
        });
        return false;
      }
      if (minS < 1 || minS > slots) {
        toast({
          title: "Invalid Minimum Slots",
          description: "Minimum slots per investor must be between 1 and total slots.",
          variant: "destructive",
        });
        return false;
      }
      if (maxS !== null && (maxS < minS || maxS > slots)) {
        toast({
          title: "Invalid Maximum Slots",
          description:
            "Maximum slots per investor must be at least the minimum slots and not exceed total slots.",
          variant: "destructive",
        });
        return false;
      }
    }

    if (idx === 2) {
      if (
        !expectedRoiPercent ||
        Number(expectedRoiPercent) < 0 ||
        !holdingPeriodMonths ||
        Number(holdingPeriodMonths) < 1
      ) {
        toast({
          title: "Missing Return & Holding Terms",
          description:
            "Buyers need to see the expected ROI (%) and holding period (months) before investing.",
          variant: "destructive",
        });
        return false;
      }
      if (exitStrategy.trim().length < 15) {
        toast({
          title: "Exit Strategy Required",
          description:
            "Please explain how and when investors receive returns or exit (at least 15 characters).",
          variant: "destructive",
        });
        return false;
      }
    }

    return true;
  };

  const createMutation = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("location", location.trim());
      formData.append("description", description.trim());
      formData.append("propertyType", propertyType);
      formData.append("developmentStage", developmentStage);
      if (propertyId) formData.append("propertyId", propertyId);
      if (fullAddress.trim()) formData.append("fullAddress", fullAddress.trim());

      formData.append("targetAmount", String(Number(targetAmount)));
      formData.append("totalSlots", String(Math.floor(Number(totalSlots))));
      if (propertyValuation)
        formData.append("propertyValuation", String(Number(propertyValuation)));
      if (vendorEquityPercent !== "")
        formData.append(
          "vendorEquityPercent",
          String(Number(vendorEquityPercent))
        );
      if (minSlotsPerInvestor)
        formData.append(
          "minSlotsPerInvestor",
          String(Math.floor(Number(minSlotsPerInvestor)))
        );
      if (maxSlotsPerInvestor)
        formData.append(
          "maxSlotsPerInvestor",
          String(Math.floor(Number(maxSlotsPerInvestor)))
        );
      if (fundingDeadline) formData.append("fundingDeadline", fundingDeadline);
      formData.append("minimumFundingRule", minimumFundingRule);

      formData.append("returnType", returnType);
      if (expectedRoiPercent !== "")
        formData.append(
          "expectedRoiPercent",
          String(Number(expectedRoiPercent))
        );
      formData.append("roiBasis", roiBasis);
      formData.append("payoutFrequency", payoutFrequency);
      if (holdingPeriodMonths)
        formData.append(
          "holdingPeriodMonths",
          String(Math.floor(Number(holdingPeriodMonths)))
        );
      if (managementFeePercent !== "")
        formData.append(
          "managementFeePercent",
          String(Number(managementFeePercent))
        );
      formData.append("legalStructure", legalStructure);
      if (exitStrategy.trim())
        formData.append("exitStrategy", exitStrategy.trim());
      if (riskDisclosure.trim())
        formData.append("riskDisclosure", riskDisclosure.trim());
      if (titleDocumentType)
        formData.append("titleDocumentType", titleDocumentType);

      for (const img of imageFiles) {
        formData.append("images", img);
      }
      if (titleDocumentFile)
        formData.append("titleDocumentFile", titleDocumentFile);
      if (surveyPlanFile) formData.append("surveyPlanFile", surveyPlanFile);
      if (valuationReportFile)
        formData.append("valuationReportFile", valuationReportFile);
      if (buildingPermitFile)
        formData.append("buildingPermitFile", buildingPermitFile);
      if (brochureFile) formData.append("brochureFile", brochureFile);
      if (agreementFile) formData.append("agreementFile", agreementFile);

      return createCoInvestmentProject(token, formData);
    },
    onSuccess: () => {
      toast({
        title: isAdmin
          ? "Co-Investment Offering Published"
          : "Submitted for PropertySec Verification",
        description: isAdmin
          ? "Your co-ownership offering is now OPEN for buyer subscriptions."
          : "Our legal team will review your title & valuation documents and activate the offering.",
        variant: "success",
      });
      resetForm();
      onSuccess();
      onClose();
    },
    onError: (err) => {
      toast({
        title: "Submission Failed",
        description:
          extractServerErrorMessage(err) ||
          "Could not submit co-investment offering.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(0) || !validateStep(1) || !validateStep(2)) return;

    if (!isAdmin && !titleDocumentFile) {
      toast({
        title: "Title Document Required",
        description:
          "Please attach the property Title Document (PDF/Image) for admin legal verification before buyers can invest.",
        variant: "destructive",
      });
      return;
    }

    createMutation.mutate();
  };

  return (
    <CustomModal
      title="Create Co-Own / Co-Invest Offering"
      isShown={isOpen}
      setIsShown={(open) => {
        if (!open) onClose();
      }}
      contentClass="max-w-2xl max-h-[90vh] overflow-y-auto"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Stepper */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 rounded-xl bg-gray-100 p-1">
          {STEPS.map((label, idx) => (
            <button
              key={label}
              type="button"
              onClick={() => {
                if (idx <= step || validateStep(step)) {
                  setStep(idx);
                }
              }}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors text-center ${
                step === idx
                  ? "bg-white text-gray-900 shadow-2xs font-semibold"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* STEP 1: Asset & Media */}
        {step === 0 && (
          <div className="space-y-4">
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-3.5 space-y-2">
              <div className="text-xs font-semibold text-gray-800">
                Link Existing Property Listing (Optional)
              </div>
              <p className="text-[11px] text-gray-500">
                Select one of your uploaded properties to reuse its photos,
                specs, and inspection link.
              </p>
              <SelectField
                value={propertyId}
                onChange={(e) => handleSelectLinkedProperty(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-800"
              >
                <option value="">
                  Standalone offering (not linked to an existing listing)
                </option>
                {myProperties.map((prop: any) => (
                  <option key={prop.id} value={prop.id}>
                    {prop.title} ({prop.address || prop.type})
                  </option>
                ))}
              </SelectField>
            </div>

            <CustomInput
              label="Offering Title *"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Lekki Phase 1 Co-Owned 4-Bed Detached Duplex"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Property Category *
                </label>
                <SelectField
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm"
                >
                  <option value="Residential">Residential</option>
                  <option value="Commercial">Commercial</option>
                  <option value="Land">Land / Site & Service</option>
                  <option value="Mixed-Use">Mixed-Use</option>
                  <option value="Shortlet / Hospitality">
                    Shortlet / Hospitality
                  </option>
                </SelectField>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  <LabelWithTooltip
                    label="Asset / Construction Stage *"
                    tooltip={COINVEST_TERMS.developmentStage}
                  />
                </label>
                <SelectField
                  value={developmentStage}
                  onChange={(e) =>
                    setDevelopmentStage(
                      e.target.value as CoInvestmentDevelopmentStage
                    )
                  }
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm"
                >
                  <option value="COMPLETED">Completed & Ready</option>
                  <option value="UNDER_CONSTRUCTION">Under Construction</option>
                  <option value="OFF_PLAN">Off-Plan Development</option>
                  <option value="LAND">Bare / Serviced Land</option>
                </SelectField>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <CustomInput
                label="City / Neighborhood *"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Lekki Phase 1, Lagos"
              />
              <CustomInput
                label="Exact Street Address"
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
                placeholder="e.g. Plot 14 Admiralty Way, Lekki Phase 1"
              />
            </div>

            <TextArea
              label="Detailed Asset & Neighbourhood Overview *"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the property specs (sqm, units/bedrooms, amenities), current occupancy or construction milestones, and why this location generates strong yield or appreciation..."
            />

            <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-800">
                  <ImagePlus className="h-4 w-4 text-primary" />
                  Property Photos {propertyId ? "(Optional — reuses linked property photos)" : "*"}
                </span>
                <span className="text-[11px] text-gray-500">
                  JPG, PNG, WEBP (max 5MB each)
                </span>
              </div>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                multiple
                onChange={(e) => {
                  const files = Array.from(e.target.files || []).slice(0, 8);
                  setImageFiles(files);
                }}
                className="block w-full text-xs text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-primary/10 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-primary hover:file:bg-primary/20"
              />
              {imageFiles.length > 0 && (
                <p className="text-[11px] font-medium text-emerald-700">
                  {imageFiles.length} photo(s) selected:{" "}
                  {imageFiles.map((f) => f.name).join(", ")}
                </p>
              )}
            </div>
          </div>
        )}

        {/* STEP 2: Financials & Slots */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <CustomInput
                label={
                  <LabelWithTooltip
                    label="Independent Market Valuation (NGN)"
                    tooltip={COINVEST_TERMS.valuation}
                  />
                }
                type="number"
                min={1}
                value={propertyValuation}
                onChange={(e) => setPropertyValuation(e.target.value)}
                placeholder="e.g. 60000000"
              />
              <CustomInput
                label={
                  <LabelWithTooltip
                    label="Target Amount to Raise (NGN) *"
                    tooltip={COINVEST_TERMS.targetRaise}
                  />
                }
                type="number"
                min={1}
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                placeholder="e.g. 50000000"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <CustomInput
                label={
                  <LabelWithTooltip
                    label="Total Slots *"
                    tooltip={COINVEST_TERMS.slot}
                  />
                }
                type="number"
                min={2}
                value={totalSlots}
                onChange={(e) => setTotalSlots(e.target.value)}
                placeholder="e.g. 50"
              />
              <CustomInput
                label={
                  <LabelWithTooltip
                    label="Min Slots / Buyer"
                    tooltip={COINVEST_TERMS.minMaxSlots}
                  />
                }
                type="number"
                min={1}
                value={minSlotsPerInvestor}
                onChange={(e) => setMinSlotsPerInvestor(e.target.value)}
                placeholder="1"
              />
              <CustomInput
                label={
                  <LabelWithTooltip
                    label="Max Slots / Buyer (Optional)"
                    tooltip={COINVEST_TERMS.minMaxSlots}
                  />
                }
                type="number"
                min={1}
                value={maxSlotsPerInvestor}
                onChange={(e) => setMaxSlotsPerInvestor(e.target.value)}
                placeholder="No cap"
              />
            </div>

            {computedPricePerSlot > 0 && (
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs flex items-center justify-between">
                <span className="text-gray-600">
                  Price per slot (
                  {(100 / Math.max(2, Math.floor(Number(totalSlots)))).toFixed(
                    2
                  )}
                  % equity each)
                </span>
                <span className="text-sm font-bold text-primary">
                  {formatPrice(computedPricePerSlot, "NGN")}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <CustomInput
                label={
                  <LabelWithTooltip
                    label="Sponsor / Vendor Retained Equity (%)"
                    tooltip={COINVEST_TERMS.vendorEquity}
                  />
                }
                type="number"
                min={0}
                max={95}
                step="0.5"
                value={vendorEquityPercent}
                onChange={(e) => setVendorEquityPercent(e.target.value)}
                placeholder="e.g. 20 (skin in the game)"
              />
              <CustomInput
                label={
                  <LabelWithTooltip
                    label="Funding Closing Deadline"
                    tooltip={COINVEST_TERMS.fundingDeadline}
                  />
                }
                type="date"
                value={fundingDeadline}
                onChange={(e) => setFundingDeadline(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                <LabelWithTooltip
                  label="Minimum Funding Protection Rule *"
                  tooltip={COINVEST_TERMS.minFundingRule}
                />
              </label>
              <SelectField
                value={minimumFundingRule}
                onChange={(e) =>
                  setMinimumFundingRule(
                    e.target.value as "ALL_OR_NOTHING" | "FLEXIBLE"
                  )
                }
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm"
              >
                <option value="ALL_OR_NOTHING">
                  All-or-Nothing (100% target required or full buyer refund)
                </option>
                <option value="FLEXIBLE">
                  Flexible Close (Sponsor covers any unsold slots at deadline)
                </option>
              </SelectField>
            </div>
          </div>
        )}

        {/* STEP 3: Returns, Governance & Risk */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  <LabelWithTooltip
                    label="Return Model *"
                    tooltip={COINVEST_TERMS.returnSource}
                  />
                </label>
                <SelectField
                  value={returnType}
                  onChange={(e) =>
                    setReturnType(e.target.value as CoInvestmentReturnType)
                  }
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm"
                >
                  <option value="HYBRID">
                    Hybrid (Rental Yield + Capital Appreciation)
                  </option>
                  <option value="RENTAL_INCOME">
                    Rental Income / Dividend Distribution
                  </option>
                  <option value="CAPITAL_APPRECIATION">
                    Capital Appreciation (Development / Resale Flip)
                  </option>
                </SelectField>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  <LabelWithTooltip
                    label="Payout Schedule *"
                    tooltip={COINVEST_TERMS.payoutSchedule}
                  />
                </label>
                <SelectField
                  value={payoutFrequency}
                  onChange={(e) =>
                    setPayoutFrequency(
                      e.target.value as CoInvestmentPayoutFrequency
                    )
                  }
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm"
                >
                  <option value="MONTHLY">Monthly Rental Payout</option>
                  <option value="QUARTERLY">Quarterly Distribution</option>
                  <option value="ANNUALLY">Annual Distribution</option>
                  <option value="AT_MATURITY">
                    Lump Sum at Maturity / Asset Exit
                  </option>
                </SelectField>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <CustomInput
                label={
                  <LabelWithTooltip
                    label="Expected ROI (%) *"
                    tooltip={COINVEST_TERMS.expectedRoi}
                  />
                }
                type="number"
                min={0}
                step="0.1"
                value={expectedRoiPercent}
                onChange={(e) => setExpectedRoiPercent(e.target.value)}
                placeholder="e.g. 18.5"
              />
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  <LabelWithTooltip
                    label="ROI Basis *"
                    tooltip={COINVEST_TERMS.roiBasis}
                  />
                </label>
                <SelectField
                  value={roiBasis}
                  onChange={(e) =>
                    setRoiBasis(e.target.value as CoInvestmentRoiBasis)
                  }
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm"
                >
                  <option value="ANNUALIZED">Annualized (% per annum)</option>
                  <option value="TOTAL_PERIOD">
                    Total over Holding Period
                  </option>
                </SelectField>
              </div>
              <CustomInput
                label={
                  <LabelWithTooltip
                    label="Holding Period (Months) *"
                    tooltip={COINVEST_TERMS.holdingPeriod}
                  />
                }
                type="number"
                min={1}
                value={holdingPeriodMonths}
                onChange={(e) => setHoldingPeriodMonths(e.target.value)}
                placeholder="e.g. 12"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  <LabelWithTooltip
                    label="Legal Co-Ownership Structure *"
                    tooltip={COINVEST_TERMS.legalStructure}
                  />
                </label>
                <SelectField
                  value={legalStructure}
                  onChange={(e) =>
                    setLegalStructure(
                      e.target.value as CoInvestmentLegalStructure
                    )
                  }
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm"
                >
                  <option value="SPV_SHAREHOLDING">
                    Dedicated SPV Shareholding
                  </option>
                  <option value="DEED_OF_CO_OWNERSHIP">
                    Registered Deed of Co-Ownership
                  </option>
                  <option value="TRUSTEE_MANAGED">
                    SEC-Licensed Trustee Managed
                  </option>
                </SelectField>
              </div>

              <CustomInput
                label={
                  <LabelWithTooltip
                    label="Annual Management Fee (%)"
                    tooltip={COINVEST_TERMS.managementFee}
                  />
                }
                type="number"
                min={0}
                max={50}
                step="0.1"
                value={managementFeePercent}
                onChange={(e) => setManagementFeePercent(e.target.value)}
                placeholder="e.g. 5"
              />
            </div>

            <TextArea
              label={
                <LabelWithTooltip
                  label="Exit Strategy & Early Liquidity Rules *"
                  tooltip={COINVEST_TERMS.exitStrategy}
                />
              }
              value={exitStrategy}
              onChange={(e) => setExitStrategy(e.target.value)}
              placeholder="Explain how co-owners exit at maturity (e.g. open-market sale, developer buyback option) and whether slots can be transferred early..."
            />

            <TextArea
              label={
                <LabelWithTooltip
                  label="Key Risk Disclosures (Shown to Buyers)"
                  tooltip={COINVEST_TERMS.riskDisclosure}
                />
              }
              value={riskDisclosure}
              onChange={(e) => setRiskDisclosure(e.target.value)}
              placeholder="Disclose relevant risks honestly (e.g. construction timeline delays, vacancy periods, market price fluctuations)..."
            />
          </div>
        )}

        {/* STEP 4: Verification & Legal Documents */}
        {step === 3 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                <LabelWithTooltip
                  label="Primary Property Title Document Type *"
                  tooltip={COINVEST_TERMS.titleDocument}
                />
              </label>
              <SelectField
                value={titleDocumentType}
                onChange={(e) => setTitleDocumentType(e.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm"
              >
                {TITLE_TYPES.map((tt) => (
                  <option key={tt} value={tt}>
                    {tt}
                  </option>
                ))}
              </SelectField>
            </div>

            {/* Admin-only confidential due diligence */}
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-3">
              <div>
                <h4 className="text-xs font-semibold text-gray-900 flex items-center gap-1">
                  <span>Verification Documents (Admin Review Only)</span>
                  <TermTooltip text={COINVEST_TERMS.confidentialDocs} />
                </h4>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Raw title deeds and survey coordinates remain private and are
                  only inspected by PropertySec Legal.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-gray-200 bg-white p-3 space-y-1.5">
                  <span className="font-medium text-gray-800 block">
                    Title Document {!isAdmin ? "*" : ""}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,image/jpeg,image/png,image/webp"
                    onChange={(e) =>
                      setTitleDocumentFile(e.target.files?.[0] || null)
                    }
                    className="block w-full text-[11px] text-gray-600"
                  />
                  {titleDocumentFile && (
                    <span className="text-[11px] text-emerald-700 inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      {titleDocumentFile.name}
                    </span>
                  )}
                </div>

                <div className="rounded-lg border border-gray-200 bg-white p-3 space-y-1.5">
                  <span className="font-medium text-gray-800 block">
                    Registered Survey Plan
                  </span>
                  <input
                    type="file"
                    accept=".pdf,image/jpeg,image/png,image/webp"
                    onChange={(e) =>
                      setSurveyPlanFile(e.target.files?.[0] || null)
                    }
                    className="block w-full text-[11px] text-gray-600"
                  />
                  {surveyPlanFile && (
                    <span className="text-[11px] text-emerald-700 inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      {surveyPlanFile.name}
                    </span>
                  )}
                </div>

                <div className="rounded-lg border border-gray-200 bg-white p-3 space-y-1.5">
                  <span className="font-medium text-gray-800 block">
                    Certified Valuation Report
                  </span>
                  <input
                    type="file"
                    accept=".pdf,image/jpeg,image/png,image/webp"
                    onChange={(e) =>
                      setValuationReportFile(e.target.files?.[0] || null)
                    }
                    className="block w-full text-[11px] text-gray-600"
                  />
                  {valuationReportFile && (
                    <span className="text-[11px] text-emerald-700 inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      {valuationReportFile.name}
                    </span>
                  )}
                </div>

                <div className="rounded-lg border border-gray-200 bg-white p-3 space-y-1.5">
                  <span className="font-medium text-gray-800 block">
                    Building Approval / Permit{" "}
                    {developmentStage === "OFF_PLAN" ||
                    developmentStage === "UNDER_CONSTRUCTION"
                      ? "(Recommended)"
                      : "(Optional)"}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,image/jpeg,image/png,image/webp"
                    onChange={(e) =>
                      setBuildingPermitFile(e.target.files?.[0] || null)
                    }
                    className="block w-full text-[11px] text-gray-600"
                  />
                  {buildingPermitFile && (
                    <span className="text-[11px] text-emerald-700 inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      {buildingPermitFile.name}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Buyer-visible documents */}
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-3">
              <div>
                <h4 className="text-xs font-semibold text-gray-900">
                  Public Investor Documents (Optional)
                </h4>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  Buyers can download these files on the offering page before
                  investing.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-gray-200 bg-white p-3 space-y-1.5">
                  <span className="font-medium text-gray-800 block">
                    Offering Brochure (PDF)
                  </span>
                  <input
                    type="file"
                    accept=".pdf,image/jpeg,image/png,image/webp"
                    onChange={(e) =>
                      setBrochureFile(e.target.files?.[0] || null)
                    }
                    className="block w-full text-[11px] text-gray-600"
                  />
                  {brochureFile && (
                    <span className="text-[11px] text-emerald-700 inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      {brochureFile.name}
                    </span>
                  )}
                </div>

                <div className="rounded-lg border border-gray-200 bg-white p-3 space-y-1.5">
                  <span className="font-medium text-gray-800 block">
                    Sample Co-Ownership Agreement (PDF)
                  </span>
                  <input
                    type="file"
                    accept=".pdf,image/jpeg,image/png,image/webp"
                    onChange={(e) =>
                      setAgreementFile(e.target.files?.[0] || null)
                    }
                    className="block w-full text-[11px] text-gray-600"
                  />
                  {agreementFile && (
                    <span className="text-[11px] text-emerald-700 inline-flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      {agreementFile.name}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {!isAdmin && (
              <p className="text-xs text-gray-500 leading-relaxed">
                Submitted offerings start in{" "}
                <span className="font-semibold text-gray-800">
                  Pending Review
                </span>{" "}
                and go live once PropertySec verifies your title and valuation
                documents.
              </p>
            )}
          </div>
        )}

        {/* Navigation Footer */}
        <div className="flex items-center justify-between gap-3 pt-2 border-t border-gray-100">
          <div>
            {step > 0 ? (
              <CustomButton
                type="button"
                variant="secondary"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
              >
                Back
              </CustomButton>
            ) : (
              <CustomButton type="button" variant="secondary" onClick={onClose}>
                Cancel
              </CustomButton>
            )}
          </div>

          <div className="flex items-center gap-2">
            {step < STEPS.length - 1 ? (
              <CustomButton
                type="button"
                onClick={() => {
                  if (validateStep(step)) {
                    setStep((s) => s + 1);
                  }
                }}
              >
                Next Step
              </CustomButton>
            ) : (
              <CustomButton type="submit" loading={createMutation.isPending}>
                {isAdmin
                  ? "Publish Offering"
                  : "Submit Offering for Verification"}
              </CustomButton>
            )}
          </div>
        </div>
      </form>
    </CustomModal>
  );
}
