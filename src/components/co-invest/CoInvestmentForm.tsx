"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDropzone } from "react-dropzone";
import { NumericFormat } from "react-number-format";
import CustomInput from "@/components/inputs/CustomInput";
import DatePickerInput from "@/components/inputs/DatePickerInput";
import TextArea from "@/components/inputs/TextArea";
import CustomButton from "@/components/buttons/CustomButton";
import TitleWithHR from "@/components/misc/TitleWithHR";
import { SelectField } from "@/components/ui/select-field";
import { toast } from "@/components/ui/use-toast";
import { extractServerErrorMessage } from "@/lib/general";
import { formatPrice } from "@/lib/payment";
import { cn } from "@/lib/utils";
import { fetchMyProperties } from "@/services/properties.service";
import {
  CoInvestmentDevelopmentStage,
  CoInvestmentLegalStructure,
  CoInvestmentPayoutFrequency,
  CoInvestmentReturnType,
  CoInvestmentRoiBasis,
  createCoInvestmentProject,
} from "@/services/co-investment.service";
import {
  ADMIN_CO_INVESTMENTS_ROUTE,
  CO_INVEST_ROUTE,
} from "@/constants/routes";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  FileText,
  UploadCloud,
  X,
} from "lucide-react";

interface Props {
  token: string;
  isAdmin?: boolean;
  fromAdmin?: boolean;
}

const STEPS = [
  { id: 0, title: "Property & Media", shortTitle: "Property" },
  { id: 1, title: "Economics & Terms", shortTitle: "Economics" },
  { id: 2, title: "Verification & Documents", shortTitle: "Documents" },
] as const;

const TITLE_TYPES = [
  "Certificate of Occupancy (C of O)",
  "Governor's Consent",
  "Registered Deed of Assignment",
  "Gazette",
  "Excision",
  "Land Certificate",
  "Other Registered Title",
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function parseNairaInput(val: string): number {
  const cleaned = val.replace(/[^0-9.]/g, "");
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : 0;
}

interface DocumentRowProps {
  label: string;
  description: string;
  visibility: "Private" | "Public";
  required?: boolean;
  file: File | null;
  onSelect: (file: File | null) => void;
}

function DocumentChecklistRow({
  label,
  description,
  visibility,
  required,
  file,
  onSelect,
}: DocumentRowProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5">
      <div className="min-w-0 space-y-0.5">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-gray-900">
            {label}
            {required && <span className="text-red-500 ml-0.5">*</span>}
          </span>
          <span
            className={cn(
              "inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium",
              visibility === "Private"
                ? "bg-gray-100 text-gray-600"
                : "bg-sky-50 text-sky-700"
            )}
          >
            {visibility}
          </span>
        </div>
        <p className="text-xs text-gray-500">{description}</p>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const selected = e.target.files?.[0] || null;
            onSelect(selected);
            e.target.value = "";
          }}
        />
        {file ? (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/60 px-2.5 py-1.5 text-xs">
            <FileText className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span className="max-w-[150px] truncate font-medium text-emerald-900">
              {file.name}
            </span>
            <span className="text-[11px] text-emerald-700 tabular-nums">
              {formatFileSize(file.size)}
            </span>
            <button
              type="button"
              onClick={() => onSelect(null)}
              aria-label={`Remove ${label}`}
              className="rounded p-0.5 text-emerald-700 hover:bg-emerald-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="rounded-lg border border-gray-300 bg-white hover:bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors cursor-pointer"
          >
            Attach file
          </button>
        )}
      </div>
    </div>
  );
}

export default function CoInvestmentForm({
  token,
  isAdmin = false,
  fromAdmin = false,
}: Props) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [step, setStep] = useState<number>(0);
  const [visitedSteps, setVisitedSteps] = useState<number[]>([0]);
  const [showAdvancedTerms, setShowAdvancedTerms] = useState<boolean>(false);

  // Step 1: Property & Media
  const [propertyId, setPropertyId] = useState("");
  const [title, setTitle] = useState("");
  const [propertyType, setPropertyType] = useState("Residential");
  const [developmentStage, setDevelopmentStage] =
    useState<CoInvestmentDevelopmentStage>("COMPLETED");
  const [location, setLocation] = useState("");
  const [fullAddress, setFullAddress] = useState("");
  const [description, setDescription] = useState("");
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);

  // Step 2: Economics & Terms
  const [targetAmount, setTargetAmount] = useState("");
  const [totalSlots, setTotalSlots] = useState("");
  const [expectedRoiPercent, setExpectedRoiPercent] = useState("");
  const [roiBasis, setRoiBasis] =
    useState<CoInvestmentRoiBasis>("ANNUALIZED");
  const [holdingPeriodMonths, setHoldingPeriodMonths] = useState("12");
  const [returnType, setReturnType] =
    useState<CoInvestmentReturnType>("HYBRID");
  const [payoutFrequency, setPayoutFrequency] =
    useState<CoInvestmentPayoutFrequency>("ANNUALLY");
  const [exitStrategy, setExitStrategy] = useState("");

  // Optional / Defaulted Structuring Terms
  const [propertyValuation, setPropertyValuation] = useState("");
  const [vendorEquityPercent, setVendorEquityPercent] = useState("");
  const [minSlotsPerInvestor, setMinSlotsPerInvestor] = useState("1");
  const [maxSlotsPerInvestor, setMaxSlotsPerInvestor] = useState("");
  const [fundingDeadline, setFundingDeadline] = useState("");
  const [minimumFundingRule, setMinimumFundingRule] = useState<
    "ALL_OR_NOTHING" | "FLEXIBLE"
  >("ALL_OR_NOTHING");
  const [managementFeePercent, setManagementFeePercent] = useState("");
  const [legalStructure, setLegalStructure] =
    useState<CoInvestmentLegalStructure>("SPV_SHAREHOLDING");
  const [riskDisclosure, setRiskDisclosure] = useState("");

  // Step 3: Documents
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

  const backHref = fromAdmin ? ADMIN_CO_INVESTMENTS_ROUTE : CO_INVEST_ROUTE;

  const { data: myPropsRes } = useQuery({
    queryKey: ["my-properties-for-coinvest", token],
    queryFn: () => fetchMyProperties(token, { limit: 50 }, { cache: "no-store" }),
    enabled: !!token,
  });

  const myProperties = myPropsRes?.data?.data || [];

  // Manage object URLs for image previews cleanly
  useEffect(() => {
    const urls = imageFiles.map((file) => URL.createObjectURL(file));
    setImagePreviews(urls);
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [imageFiles]);

  const onDropImages = useCallback((acceptedFiles: File[]) => {
    if (!acceptedFiles.length) return;
    setImageFiles((prev) => {
      const combined = [...prev];
      for (const f of acceptedFiles) {
        if (combined.length >= 8) break;
        if (f.size > 5 * 1024 * 1024) continue;
        const exists = combined.some(
          (item) => item.name === f.name && item.size === f.size
        );
        if (!exists) combined.push(f);
      }
      return combined;
    });
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: onDropImages,
    accept: {
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
      "image/webp": [".webp"],
      "image/avif": [".avif"],
    },
    maxFiles: 8,
  });

  const targetNumeric = useMemo(
    () => parseNairaInput(targetAmount),
    [targetAmount]
  );

  const slotsNumeric = useMemo(
    () => Math.floor(Number(totalSlots) || 0),
    [totalSlots]
  );

  const computedPricePerSlot = useMemo(() => {
    if (targetNumeric > 0 && slotsNumeric >= 2) {
      return Math.round((targetNumeric / slotsNumeric) * 100) / 100;
    }
    return 0;
  }, [targetNumeric, slotsNumeric]);

  const equityPerSlot = useMemo(() => {
    if (slotsNumeric >= 2) {
      return (100 / slotsNumeric).toFixed(2);
    }
    return null;
  }, [slotsNumeric]);

  const handleSelectLinkedProperty = (selectedId: string) => {
    setPropertyId(selectedId);
    if (!selectedId) return;
    const found = myProperties.find((p: any) => p.id === selectedId);
    if (!found) return;

    if (!title.trim() && found.title) setTitle(found.title);
    if (!fullAddress.trim() && found.address) setFullAddress(found.address);
    if (!location.trim() && found.address) setLocation(found.address);
    if (!description.trim() && found.description) {
      setDescription(found.description);
    }
    if (found.type) setPropertyType(String(found.type));
    if (!propertyValuation && found.price) {
      setPropertyValuation(String(found.price));
    }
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
            "Enter an offering title, location, and an overview of at least 20 characters.",
          variant: "destructive",
        });
        return false;
      }
      if (!propertyId && imageFiles.length === 0) {
        toast({
          title: "Property Photos Required",
          description:
            "Upload at least one property photo or link an existing listing.",
          variant: "destructive",
        });
        return false;
      }
    }

    if (idx === 1) {
      const minS = Math.floor(Number(minSlotsPerInvestor || 1));
      const maxS = maxSlotsPerInvestor
        ? Math.floor(Number(maxSlotsPerInvestor))
        : null;

      if (targetNumeric <= 0 || slotsNumeric < 2) {
        toast({
          title: "Invalid Financial Structure",
          description:
            "Enter a positive target raise and at least 2 total ownership slots.",
          variant: "destructive",
        });
        return false;
      }
      if (minS < 1 || minS > slotsNumeric) {
        toast({
          title: "Invalid Minimum Slots",
          description:
            "Minimum slots per buyer must be between 1 and total slots.",
          variant: "destructive",
        });
        return false;
      }
      if (maxS !== null && (maxS < minS || maxS > slotsNumeric)) {
        toast({
          title: "Invalid Maximum Slots",
          description:
            "Maximum slots per buyer must be between minimum slots and total slots.",
          variant: "destructive",
        });
        return false;
      }
      if (
        !expectedRoiPercent ||
        Number(expectedRoiPercent) < 0 ||
        !holdingPeriodMonths ||
        Number(holdingPeriodMonths) < 1
      ) {
        toast({
          title: "Missing Return Terms",
          description:
            "Enter the expected return (%) and holding period in months.",
          variant: "destructive",
        });
        return false;
      }
      if (exitStrategy.trim().length < 15) {
        toast({
          title: "Exit Strategy Required",
          description:
            "Describe how investors exit or receive returns (at least 15 characters).",
          variant: "destructive",
        });
        return false;
      }
    }

    return true;
  };

  const goToStep = (nextIdx: number) => {
    setStep(nextIdx);
    setVisitedSteps((prev) =>
      prev.includes(nextIdx) ? prev : [...prev, nextIdx]
    );
    window.scrollTo({ top: 0, behavior: "smooth" });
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

      formData.append("targetAmount", String(targetNumeric));
      formData.append("totalSlots", String(slotsNumeric));

      const valuationNumeric = parseNairaInput(propertyValuation);
      if (valuationNumeric > 0) {
        formData.append("propertyValuation", String(valuationNumeric));
      }
      if (vendorEquityPercent !== "") {
        formData.append(
          "vendorEquityPercent",
          String(Number(vendorEquityPercent))
        );
      }
      if (minSlotsPerInvestor) {
        formData.append(
          "minSlotsPerInvestor",
          String(Math.floor(Number(minSlotsPerInvestor)))
        );
      }
      if (maxSlotsPerInvestor) {
        formData.append(
          "maxSlotsPerInvestor",
          String(Math.floor(Number(maxSlotsPerInvestor)))
        );
      }
      if (fundingDeadline) formData.append("fundingDeadline", fundingDeadline);
      formData.append("minimumFundingRule", minimumFundingRule);

      formData.append("returnType", returnType);
      if (expectedRoiPercent !== "") {
        formData.append(
          "expectedRoiPercent",
          String(Number(expectedRoiPercent))
        );
      }
      formData.append("roiBasis", roiBasis);
      formData.append("payoutFrequency", payoutFrequency);
      if (holdingPeriodMonths) {
        formData.append(
          "holdingPeriodMonths",
          String(Math.floor(Number(holdingPeriodMonths)))
        );
      }
      if (managementFeePercent !== "") {
        formData.append(
          "managementFeePercent",
          String(Number(managementFeePercent))
        );
      }
      formData.append("legalStructure", legalStructure);
      if (exitStrategy.trim()) {
        formData.append("exitStrategy", exitStrategy.trim());
      }
      if (riskDisclosure.trim()) {
        formData.append("riskDisclosure", riskDisclosure.trim());
      }
      if (titleDocumentType) {
        formData.append("titleDocumentType", titleDocumentType);
      }

      for (const img of imageFiles) {
        formData.append("images", img);
      }
      if (titleDocumentFile) {
        formData.append("titleDocumentFile", titleDocumentFile);
      }
      if (surveyPlanFile) formData.append("surveyPlanFile", surveyPlanFile);
      if (valuationReportFile) {
        formData.append("valuationReportFile", valuationReportFile);
      }
      if (buildingPermitFile) {
        formData.append("buildingPermitFile", buildingPermitFile);
      }
      if (brochureFile) formData.append("brochureFile", brochureFile);
      if (agreementFile) formData.append("agreementFile", agreementFile);

      return createCoInvestmentProject(token, formData);
    },
    onSuccess: (res: any) => {
      toast({
        title: isAdmin
          ? "Offering Published"
          : "Submitted for Verification",
        description: isAdmin
          ? "Your co-investment offering is now open for subscriptions."
          : "Our legal team will review your title documents and activate the offering.",
        variant: "success",
      });
      queryClient.invalidateQueries({ queryKey: ["co-investments"] });
      queryClient.invalidateQueries({ queryKey: ["my-co-investments"] });

      const createdId = res?.data?.id;
      if (fromAdmin) {
        router.push(ADMIN_CO_INVESTMENTS_ROUTE);
      } else if (createdId) {
        router.push(`/co-invest/${createdId}`);
      } else {
        router.push(CO_INVEST_ROUTE);
      }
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
    if (!validateStep(0) || !validateStep(1)) return;

    if (!isAdmin && !titleDocumentFile) {
      toast({
        title: "Title Document Required",
        description:
          "Attach the property title document for legal verification before publishing.",
        variant: "destructive",
      });
      return;
    }

    createMutation.mutate();
  };

  return (
    <div className="max-w-[1060px] mx-auto space-y-6">
      {/* Header */}
      <div>
        <Link
          href={backHref}
          className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-900 mb-2 transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>
            {fromAdmin
              ? "Back to Co-Investments Governance"
              : "Back to Co-Investments"}
          </span>
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
          New Co-Investment Offering
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Provide property details, slot economics, and verification documents in three steps.
        </p>
      </div>

      {/* 12-Column Editorial Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Form Canvas */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-gray-200 p-6 sm:p-8 shadow-xs">
          {/* Stepper */}
          <nav
            aria-label="Offering creation steps"
            className="grid grid-cols-3 gap-2.5 mb-8"
          >
            {STEPS.map((item) => {
              const isActive = step === item.id;
              const isCompleted =
                item.id < step ||
                (visitedSteps.includes(item.id) && item.id !== step);
              const isClickable =
                item.id <= step || visitedSteps.includes(item.id);

              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!isClickable}
                  onClick={() => {
                    if (item.id <= step || validateStep(step)) {
                      goToStep(item.id);
                    }
                  }}
                  className={cn(
                    "flex items-center gap-2.5 p-3 rounded-xl border text-left transition-all",
                    isActive
                      ? "border-primary bg-primary/[0.04] text-primary"
                      : isCompleted
                        ? "border-emerald-200 bg-emerald-50/40 text-emerald-800 hover:bg-emerald-50"
                        : "border-gray-200 bg-gray-50/60 text-gray-400 cursor-not-allowed"
                  )}
                >
                  <span
                    className={cn(
                      "w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold shrink-0",
                      isActive
                        ? "bg-primary text-white"
                        : isCompleted
                          ? "bg-emerald-600 text-white"
                          : "bg-gray-200 text-gray-500"
                    )}
                  >
                    {isCompleted && !isActive ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      item.id + 1
                    )}
                  </span>
                  <span className="text-xs sm:text-sm font-medium truncate">
                    <span className="hidden sm:inline">{item.title}</span>
                    <span className="sm:hidden">{item.shortTitle}</span>
                  </span>
                </button>
              );
            })}
          </nav>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* STEP 1: Property & Media */}
            {step === 0 && (
              <div className="space-y-6">
                {myProperties.length > 0 && (
                  <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-4 space-y-2">
                    <label className="block text-xs font-medium text-gray-700">
                      Link an existing property listing (optional)
                    </label>
                    <SelectField
                      value={propertyId}
                      onChange={(e) => handleSelectLinkedProperty(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800"
                    >
                      <option value="">
                        Standalone offering (not linked to a listing)
                      </option>
                      {myProperties.map((prop: any) => (
                        <option key={prop.id} value={prop.id}>
                          {prop.title} ({prop.address || prop.type})
                        </option>
                      ))}
                    </SelectField>
                    {propertyId && (
                      <p className="text-xs text-emerald-700">
                        Details and photos from your linked listing will be reused automatically.
                      </p>
                    )}
                  </div>
                )}

                <TitleWithHR title="Property Details" className="mb-0" />

                <CustomInput
                  label="Offering Title *"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Lekki Phase 1 4-Bed Detached Duplex"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1.5">
                      Property Category *
                    </label>
                    <SelectField
                      value={propertyType}
                      onChange={(e) => setPropertyType(e.target.value)}
                      className="h-10 sm:h-11 w-full rounded-lg border border-gray-300 bg-white px-3.5 text-sm text-gray-900"
                    >
                      <option value="Residential">Residential</option>
                      <option value="Commercial">Commercial</option>
                      <option value="Land">Land</option>
                      <option value="Mixed-Use">Mixed-Use</option>
                      <option value="Hospitality">Hospitality</option>
                    </SelectField>
                  </div>

                  <div>
                    <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1.5">
                      Development Stage *
                    </label>
                    <SelectField
                      value={developmentStage}
                      onChange={(e) =>
                        setDevelopmentStage(
                          e.target.value as CoInvestmentDevelopmentStage
                        )
                      }
                      className="h-10 sm:h-11 w-full rounded-lg border border-gray-300 bg-white px-3.5 text-sm text-gray-900"
                    >
                      <option value="COMPLETED">Completed</option>
                      <option value="UNDER_CONSTRUCTION">
                        Under Construction
                      </option>
                      <option value="OFF_PLAN">Off-Plan</option>
                      <option value="LAND">Serviced Land</option>
                    </SelectField>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <CustomInput
                    label="Location *"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Lekki Phase 1, Lagos"
                  />
                  <CustomInput
                    label="Street Address"
                    value={fullAddress}
                    onChange={(e) => setFullAddress(e.target.value)}
                    placeholder="e.g. Plot 14 Admiralty Way"
                  />
                </div>

                <TextArea
                  label="Property Overview *"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the property specifications, current occupancy or build progress, and expected rental or capital demand..."
                />

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs md:text-sm font-medium text-gray-700">
                      Property Photos{" "}
                      {propertyId ? "(Optional)" : "*"}
                    </label>
                    <span className="text-xs text-gray-400">
                      Up to 8 images · Max 5 MB each
                    </span>
                  </div>

                  <div
                    {...getRootProps()}
                    className={cn(
                      "flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-7 text-center cursor-pointer transition-colors",
                      isDragActive
                        ? "border-primary bg-primary/[0.04]"
                        : "border-gray-300 bg-gray-50/70 hover:bg-gray-50"
                    )}
                  >
                    <input {...getInputProps()} />
                    <div className="rounded-lg border border-gray-200 bg-white p-2 shadow-2xs mb-2">
                      <UploadCloud className="w-5 h-5 text-gray-500" />
                    </div>
                    <p className="text-sm text-gray-700">
                      <span className="font-medium text-primary">
                        Click to upload
                      </span>{" "}
                      or drag and drop
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      JPG, PNG, or WEBP
                    </p>
                  </div>

                  {imagePreviews.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 pt-2">
                      {imagePreviews.map((src, idx) => (
                        <div
                          key={src}
                          className="relative aspect-[4/3] rounded-lg overflow-hidden border border-gray-200 bg-gray-100"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={src}
                            alt={`Preview ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setImageFiles((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            aria-label="Remove image"
                            className="absolute top-1.5 right-1.5 rounded-full bg-black/65 p-1 text-white hover:bg-black/80"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-3">
                  <CustomButton
                    type="button"
                    variant="secondary"
                    onClick={() => router.push(backHref)}
                  >
                    Cancel
                  </CustomButton>
                  <CustomButton
                    type="button"
                    onClick={() => {
                      if (validateStep(0)) goToStep(1);
                    }}
                    className="inline-flex items-center gap-1.5"
                  >
                    <span>Next: Economics</span>
                    <ChevronRight className="w-4 h-4" />
                  </CustomButton>
                </div>
              </div>
            )}

            {/* STEP 2: Economics & Terms */}
            {step === 1 && (
              <div className="space-y-6">
                <TitleWithHR title="Core Economics" className="mb-0" />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1.5">
                      Target Raise (NGN) *
                    </label>
                    <NumericFormat
                      value={targetAmount}
                      onValueChange={(values) => setTargetAmount(values.value)}
                      thousandSeparator=","
                      prefix="₦"
                      allowNegative={false}
                      placeholder="e.g. ₦50,000,000"
                      className="h-10 sm:h-11 px-3.5 w-full rounded-lg outline-none text-sm text-gray-900 bg-white placeholder:text-gray-400 border border-gray-300 focus:border-primary focus:ring-2 focus:ring-primary/15 tabular-nums"
                    />
                  </div>

                  <CustomInput
                    label="Total Slots *"
                    type="number"
                    min={2}
                    value={totalSlots}
                    onChange={(e) => setTotalSlots(e.target.value)}
                    placeholder="e.g. 50"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1.5">
                      Expected Return (%) *
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min={0}
                        step="0.1"
                        value={expectedRoiPercent}
                        onChange={(e) => setExpectedRoiPercent(e.target.value)}
                        placeholder="e.g. 18.5"
                        className="h-10 sm:h-11 px-3.5 w-full rounded-lg outline-none text-sm text-gray-900 bg-white placeholder:text-gray-400 border border-gray-300 focus:border-primary focus:ring-2 focus:ring-primary/15 tabular-nums"
                      />
                      <SelectField
                        value={roiBasis}
                        onChange={(e) =>
                          setRoiBasis(e.target.value as CoInvestmentRoiBasis)
                        }
                        className="h-10 sm:h-11 rounded-lg border border-gray-300 bg-white px-3 text-xs sm:text-sm text-gray-800 shrink-0"
                      >
                        <option value="ANNUALIZED">Annualized</option>
                        <option value="TOTAL_PERIOD">Total Period</option>
                      </SelectField>
                    </div>
                  </div>

                  <CustomInput
                    label="Holding Period (Months) *"
                    type="number"
                    min={1}
                    value={holdingPeriodMonths}
                    onChange={(e) => setHoldingPeriodMonths(e.target.value)}
                    placeholder="e.g. 12"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1.5">
                      Return Model *
                    </label>
                    <SelectField
                      value={returnType}
                      onChange={(e) =>
                        setReturnType(e.target.value as CoInvestmentReturnType)
                      }
                      className="h-10 sm:h-11 w-full rounded-lg border border-gray-300 bg-white px-3.5 text-sm text-gray-900"
                    >
                      <option value="HYBRID">
                        Hybrid (Rental + Appreciation)
                      </option>
                      <option value="RENTAL_INCOME">Rental Income</option>
                      <option value="CAPITAL_APPRECIATION">
                        Capital Appreciation
                      </option>
                    </SelectField>
                  </div>

                  <div>
                    <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1.5">
                      Payout Schedule *
                    </label>
                    <SelectField
                      value={payoutFrequency}
                      onChange={(e) =>
                        setPayoutFrequency(
                          e.target.value as CoInvestmentPayoutFrequency
                        )
                      }
                      className="h-10 sm:h-11 w-full rounded-lg border border-gray-300 bg-white px-3.5 text-sm text-gray-900"
                    >
                      <option value="MONTHLY">Monthly</option>
                      <option value="QUARTERLY">Quarterly</option>
                      <option value="ANNUALLY">Annual</option>
                      <option value="AT_MATURITY">At Maturity</option>
                    </SelectField>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <TextArea
                    label="Exit Strategy *"
                    value={exitStrategy}
                    onChange={(e) => setExitStrategy(e.target.value)}
                    placeholder="Explain how co-owners realize returns at maturity (e.g. open-market sale, developer buyback) and whether early slot transfers are allowed..."
                  />
                  <p className="text-xs text-gray-500">
                    Shown directly on the offering page so buyers understand liquidity before investing.
                  </p>
                </div>

                {/* Collapsible Structuring, Limits & Risk */}
                <div className="rounded-xl border border-gray-200 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedTerms((prev) => !prev)}
                    className="w-full flex items-center justify-between gap-4 bg-gray-50/70 hover:bg-gray-50 px-4 py-3.5 text-left transition-colors cursor-pointer"
                  >
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        Additional Terms & Risk Notes
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Defaults: {minimumFundingRule === "ALL_OR_NOTHING" ? "All-or-Nothing" : "Flexible"} ·{" "}
                        {legalStructure === "SPV_SHAREHOLDING"
                          ? "SPV Shareholding"
                          : legalStructure === "DEED_OF_CO_OWNERSHIP"
                            ? "Deed of Co-Ownership"
                            : "Trustee Managed"}{" "}
                        · Min {minSlotsPerInvestor || 1} slot
                      </p>
                    </div>
                    {showAdvancedTerms ? (
                      <ChevronUp className="w-4 h-4 text-gray-500 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-gray-500 shrink-0" />
                    )}
                  </button>

                  {showAdvancedTerms && (
                    <div className="p-5 space-y-5 border-t border-gray-200 bg-white">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                          <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1.5">
                            Market Valuation (NGN)
                          </label>
                          <NumericFormat
                            value={propertyValuation}
                            onValueChange={(values) =>
                              setPropertyValuation(values.value)
                            }
                            thousandSeparator=","
                            prefix="₦"
                            allowNegative={false}
                            placeholder="e.g. ₦60,000,000"
                            className="h-10 sm:h-11 px-3.5 w-full rounded-lg outline-none text-sm text-gray-900 bg-white placeholder:text-gray-400 border border-gray-300 focus:border-primary focus:ring-2 focus:ring-primary/15 tabular-nums"
                          />
                        </div>

                        <CustomInput
                          label="Sponsor Equity (%)"
                          type="number"
                          min={0}
                          max={95}
                          step="0.5"
                          value={vendorEquityPercent}
                          onChange={(e) =>
                            setVendorEquityPercent(e.target.value)
                          }
                          placeholder="e.g. 20"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <CustomInput
                          label="Minimum Slots"
                          type="number"
                          min={1}
                          value={minSlotsPerInvestor}
                          onChange={(e) =>
                            setMinSlotsPerInvestor(e.target.value)
                          }
                          placeholder="1"
                        />
                        <CustomInput
                          label="Maximum Slots (Optional)"
                          type="number"
                          min={1}
                          value={maxSlotsPerInvestor}
                          onChange={(e) =>
                            setMaxSlotsPerInvestor(e.target.value)
                          }
                          placeholder="No cap"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <DatePickerInput
                          label="Closing Date"
                          value={fundingDeadline}
                          onValueChange={setFundingDeadline}
                          minDate={new Date()}
                          placeholder="Select closing date"
                        />
                        <CustomInput
                          label="Management Fee (%)"
                          type="number"
                          min={0}
                          max={50}
                          step="0.1"
                          value={managementFeePercent}
                          onChange={(e) =>
                            setManagementFeePercent(e.target.value)
                          }
                          placeholder="e.g. 5"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                          <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1.5">
                            Funding Protection
                          </label>
                          <SelectField
                            value={minimumFundingRule}
                            onChange={(e) =>
                              setMinimumFundingRule(
                                e.target.value as "ALL_OR_NOTHING" | "FLEXIBLE"
                              )
                            }
                            className="h-10 sm:h-11 w-full rounded-lg border border-gray-300 bg-white px-3.5 text-sm text-gray-900"
                          >
                            <option value="ALL_OR_NOTHING">
                              All-or-Nothing (Refund if target unmet)
                            </option>
                            <option value="FLEXIBLE">
                              Flexible Close (Sponsor backstopped)
                            </option>
                          </SelectField>
                        </div>

                        <div>
                          <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1.5">
                            Legal Structure
                          </label>
                          <SelectField
                            value={legalStructure}
                            onChange={(e) =>
                              setLegalStructure(
                                e.target.value as CoInvestmentLegalStructure
                              )
                            }
                            className="h-10 sm:h-11 w-full rounded-lg border border-gray-300 bg-white px-3.5 text-sm text-gray-900"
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
                      </div>

                      <TextArea
                        label="Risk Notes"
                        value={riskDisclosure}
                        onChange={(e) => setRiskDisclosure(e.target.value)}
                        placeholder="Disclose relevant market, construction, or occupancy risks upfront..."
                      />
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-3">
                  <CustomButton
                    type="button"
                    variant="secondary"
                    onClick={() => goToStep(0)}
                  >
                    Back
                  </CustomButton>
                  <CustomButton
                    type="button"
                    onClick={() => {
                      if (validateStep(1)) goToStep(2);
                    }}
                    className="inline-flex items-center gap-1.5"
                  >
                    <span>Next: Documents</span>
                    <ChevronRight className="w-4 h-4" />
                  </CustomButton>
                </div>
              </div>
            )}

            {/* STEP 3: Verification & Documents */}
            {step === 2 && (
              <div className="space-y-6">
                <TitleWithHR title="Legal Verification" className="mb-0" />

                <div>
                  <label className="block text-xs md:text-sm font-medium text-gray-700 mb-1.5">
                    Title Document Type *
                  </label>
                  <SelectField
                    value={titleDocumentType}
                    onChange={(e) => setTitleDocumentType(e.target.value)}
                    className="h-10 sm:h-11 w-full rounded-lg border border-gray-300 bg-white px-3.5 text-sm text-gray-900"
                  >
                    {TITLE_TYPES.map((tt) => (
                      <option key={tt} value={tt}>
                        {tt}
                      </option>
                    ))}
                  </SelectField>
                </div>

                <div className="rounded-xl border border-gray-200 overflow-hidden bg-white">
                  <div className="bg-gray-50/80 px-4 py-3 border-b border-gray-200">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-600">
                      Confidential Legal Verification
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Reviewed privately by PropertySec Legal and never exposed to the public.
                    </p>
                  </div>
                  <div className="divide-y divide-gray-100">
                    <DocumentChecklistRow
                      label="Title Document"
                      description="PDF or clear scan of the primary ownership deed."
                      visibility="Private"
                      required={!isAdmin}
                      file={titleDocumentFile}
                      onSelect={setTitleDocumentFile}
                    />
                    <DocumentChecklistRow
                      label="Registered Survey Plan"
                      description="Survey plan matching the property boundaries."
                      visibility="Private"
                      file={surveyPlanFile}
                      onSelect={setSurveyPlanFile}
                    />
                    <DocumentChecklistRow
                      label="Valuation Report"
                      description="Independent estate surveyor valuation."
                      visibility="Private"
                      file={valuationReportFile}
                      onSelect={setValuationReportFile}
                    />
                    <DocumentChecklistRow
                      label="Building Permit"
                      description={
                        developmentStage === "OFF_PLAN" ||
                        developmentStage === "UNDER_CONSTRUCTION"
                          ? "Recommended for ongoing developments."
                          : "Optional planning approval."
                      }
                      visibility="Private"
                      file={buildingPermitFile}
                      onSelect={setBuildingPermitFile}
                    />
                  </div>

                  <div className="bg-gray-50/80 px-4 py-3 border-y border-gray-200">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-600">
                      Public Investor Downloads
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Optional files buyers can download on the offering page.
                    </p>
                  </div>
                  <div className="divide-y divide-gray-100">
                    <DocumentChecklistRow
                      label="Offering Brochure"
                      description="Investor deck or property fact sheet (PDF)."
                      visibility="Public"
                      file={brochureFile}
                      onSelect={setBrochureFile}
                    />
                    <DocumentChecklistRow
                      label="Co-Ownership Agreement"
                      description="Sample legal agreement for prospective buyers."
                      visibility="Public"
                      file={agreementFile}
                      onSelect={setAgreementFile}
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-3">
                  <CustomButton
                    type="button"
                    variant="secondary"
                    onClick={() => goToStep(1)}
                  >
                    Back
                  </CustomButton>
                  <CustomButton
                    type="submit"
                    loading={createMutation.isPending}
                  >
                    {isAdmin
                      ? "Publish Offering"
                      : "Submit for Verification"}
                  </CustomButton>
                </div>
              </div>
            )}
          </form>
        </div>

        {/* Sticky Live Summary Rail */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs space-y-4">
            <div className="pb-3 border-b border-gray-100">
              <p className="text-xs font-medium text-gray-500">
                Offering Summary
              </p>
              <h2 className="text-base font-semibold text-gray-900 mt-1 line-clamp-2">
                {title.trim() || "Untitled Offering"}
              </h2>
              <p className="text-xs text-gray-500 mt-0.5 truncate">
                {location.trim() || "Location pending"} · {propertyType}
              </p>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-baseline justify-between">
                <span className="text-gray-500">Price per Slot</span>
                <span className="text-base font-semibold text-primary tabular-nums">
                  {computedPricePerSlot > 0
                    ? formatPrice(computedPricePerSlot, "NGN")
                    : "—"}
                </span>
              </div>

              <div className="flex items-baseline justify-between">
                <span className="text-gray-500">Equity per Slot</span>
                <span className="font-medium text-gray-900 tabular-nums">
                  {equityPerSlot ? `${equityPerSlot}%` : "—"}
                </span>
              </div>

              <div className="flex items-baseline justify-between">
                <span className="text-gray-500">Target Raise</span>
                <span className="font-medium text-gray-900 tabular-nums">
                  {targetNumeric > 0 ? formatPrice(targetNumeric, "NGN") : "—"}
                </span>
              </div>

              <div className="flex items-baseline justify-between">
                <span className="text-gray-500">Total Slots</span>
                <span className="font-medium text-gray-900 tabular-nums">
                  {slotsNumeric >= 2 ? slotsNumeric : "—"}
                </span>
              </div>

              <div className="flex items-baseline justify-between">
                <span className="text-gray-500">Projected Return</span>
                <span className="font-medium text-gray-900 tabular-nums">
                  {expectedRoiPercent
                    ? `${expectedRoiPercent}% ${roiBasis === "TOTAL_PERIOD" ? "total" : "p.a."}`
                    : "—"}
                </span>
              </div>

              <div className="flex items-baseline justify-between">
                <span className="text-gray-500">Holding Period</span>
                <span className="font-medium text-gray-900 tabular-nums">
                  {holdingPeriodMonths ? `${holdingPeriodMonths} months` : "—"}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-gray-100 text-xs text-gray-500 leading-relaxed">
              {isAdmin
                ? "As an admin, publishing opens this offering immediately for buyer subscriptions."
                : "Submitted offerings start in Pending Review until PropertySec Legal verifies your title documents."}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
