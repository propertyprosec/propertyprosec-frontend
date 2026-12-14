"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useUser } from "@/hooks/useUser";
import {
  fetchCoInvestmentById,
  ICoInvestmentProject,
} from "@/services/co-investment.service";
import CoInvestCheckoutModal, {
  computeProjectedReturn,
  formatEnumLabel,
} from "@/components/co-invest/CoInvestCheckoutModal";
import {
  COINVEST_TERMS,
  LabelWithTooltip,
  TermTooltip,
} from "@/components/co-invest/TermTooltip";
import CustomButton from "@/components/buttons/CustomButton";
import CustomInput from "@/components/inputs/CustomInput";
import EmptyState from "@/components/misc/Empty";
import { formatPrice } from "@/lib/payment";
import { formatDate } from "@/lib/date";
import { normalizeMediaUrl } from "@/lib/files";
import { getInitials } from "@/lib/user";
import {
  Building2,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  Layers,
  Percent,
  ShieldCheck,
  Users,
} from "lucide-react";

export default function CoInvestmentDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { token, user } = useUser();
  const projectId = String(params?.id || "");

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [estimatorSlots, setEstimatorSlots] = useState(1);
  const [showCheckout, setShowCheckout] = useState(false);

  const { data: res, isLoading } = useQuery({
    queryKey: ["co-investment-detail", projectId, token],
    queryFn: () => fetchCoInvestmentById(projectId, token || undefined),
    enabled: !!projectId,
  });

  const project: ICoInvestmentProject | null = res?.data || null;

  const gallery = useMemo(() => {
    if (!project) return [];
    const urls: string[] = [];
    const pushUrl = (raw?: string | null) => {
      if (!raw) return;
      const norm = normalizeMediaUrl(raw);
      if (norm && !urls.includes(norm)) urls.push(norm);
    };

    pushUrl(project.imageUrl);
    if (Array.isArray(project.galleryUrls)) {
      for (const u of project.galleryUrls) pushUrl(u);
    }
    if (project.property?.files) {
      for (const f of project.property.files) {
        if (f.fileType === "image") pushUrl(f.fileUrl);
      }
    }
    pushUrl(project.property?.defaultImageUrl);
    return urls;
  }, [project]);

  if (isLoading) {
    return (
      <div className="bg-white p-10 rounded-2xl border border-gray-200 shadow-sm text-center text-sm text-gray-500">
        Loading offering details...
      </div>
    );
  }

  if (!project) {
    return (
      <div className="bg-white p-5 sm:p-8 rounded-2xl border border-gray-200 shadow-sm space-y-4">
        <button
          type="button"
          onClick={() => router.push("/co-invest")}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to co-investments</span>
        </button>
        <EmptyState
          title="Offering not found"
          message="This co-investment offering may be awaiting review or no longer available."
        />
      </div>
    );
  }

  const target = Number(project.targetAmount) || 1;
  const raised = Number(project.amountRaised) || 0;
  const progress = Math.min(100, Math.round((raised / target) * 100));
  const coOwnerCount = new Set(
    (project.shares || []).map((s) => s.investorId)
  ).size;

  const minSlots = Math.min(
    Math.max(1, Number(project.availableSlots || 1)),
    Math.max(1, Number(project.minSlotsPerInvestor || 1))
  );
  const maxSlots =
    project.maxSlotsPerInvestor && Number(project.maxSlotsPerInvestor) > 0
      ? Math.min(
          Math.max(1, Number(project.availableSlots || 1)),
          Number(project.maxSlotsPerInvestor)
        )
      : Math.max(1, Number(project.availableSlots || 1));

  const safeSlots = Math.max(minSlots, Math.min(maxSlots, estimatorSlots));
  const estimatedCost =
    Math.round(Number(project.pricePerSlot) * safeSlots * 100) / 100;
  const estimatedSharePct = (
    (safeSlots / Math.max(1, Number(project.totalSlots || 1))) *
    100
  ).toFixed(2);
  const projection = computeProjectedReturn(estimatedCost, project);

  const verif = project.verificationSummary;
  const publicDocs = (project.documents || []).filter(
    (d) => d.visibility === "public"
  );
  const isDeadlinePassed = Boolean(
    project.fundingDeadline &&
      new Date(project.fundingDeadline).getTime() < Date.now()
  );
  const canInvest =
    project.status === "OPEN" &&
    Number(project.availableSlots) > 0 &&
    !isDeadlinePassed;

  const isOwnerOrAdmin = Boolean(
    user && (user.id === project.createdBy || user.role === "admin")
  );

  const locationDisplay = project.fullAddress
    ? `${project.fullAddress} (${project.location})`
    : project.location;

  return (
    <div className="bg-white p-5 sm:p-8 rounded-2xl border border-gray-200 shadow-sm">
      {/* Top Bar — matches PropertyWrapper & ProductWrapper */}
      <div className="border-b border-gray-100 mb-6 pb-4 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
          onClick={() => router.push("/co-invest")}
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to co-investments</span>
        </button>

        <div className="flex items-center gap-2">
          {project.propertyId && (
            <Link
              href={`/properties/${project.propertyId}`}
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              <span>View linked property</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          )}
          <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2.5 py-1 rounded-md">
            {project.propertyType || "Co-Ownership"}
          </span>
        </div>
      </div>

      {/* 12-Column Split — matches PropertyWrapper & ProductWrapper */}
      <div className="lg:grid lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN (7 cols): Media Carousel + Editorial Sections */}
        <div className="lg:col-span-7 mb-8 lg:mb-0 space-y-6">
          {/* Carousel — matches ProductImageGallery */}
          <div>
            <div className="relative w-full h-[320px] sm:h-[420px] overflow-hidden rounded-xl border border-gray-200 bg-gray-100">
              {gallery.length > 0 ? (
                <>
                  <Image
                    src={gallery[activeImageIdx] || gallery[0]}
                    alt={project.title}
                    width={800}
                    height={500}
                    className="object-cover w-full h-full"
                  />

                  <div className="absolute bottom-3 right-3 z-10 bg-black/65 backdrop-blur-sm text-white text-xs font-medium px-2.5 py-1 rounded-md">
                    {activeImageIdx + 1} / {gallery.length}
                  </div>

                  {gallery.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveImageIdx((prev) =>
                            prev === 0 ? gallery.length - 1 : prev - 1
                          )
                        }
                        className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-gray-900 shadow-sm rounded-full p-2 transition-all z-10"
                        aria-label="Previous image"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveImageIdx((prev) =>
                            prev === gallery.length - 1 ? 0 : prev + 1
                          )
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-gray-900 shadow-sm rounded-full p-2 transition-all z-10"
                        aria-label="Next image"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </>
                  )}
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 gap-2">
                  <Building2 className="w-12 h-12 stroke-[1.5]" />
                  <span className="text-sm">No property images available</span>
                </div>
              )}
            </div>

            {gallery.length > 1 && (
              <div className="flex items-center gap-2.5 mt-3 overflow-x-auto pb-1">
                {gallery.map((url, idx) => (
                  <button
                    key={url}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`relative h-16 w-20 shrink-0 rounded-lg overflow-hidden border-2 transition-all ${
                      activeImageIdx === idx
                        ? "border-primary ring-2 ring-primary/20"
                        : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={url}
                      alt={`Thumbnail ${idx + 1}`}
                      width={80}
                      height={64}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Description */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
              Description
            </h3>
            <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
              {project.description}
            </p>
          </div>

          {/* Financial & Legal Breakdown — neutral definition table */}
          <div className="p-4 sm:p-5 rounded-xl bg-gray-50 border border-gray-200/80 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Financial & Governance Terms
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 text-xs">
              <div>
                <LabelWithTooltip
                  label="Target Raise"
                  tooltip={COINVEST_TERMS.targetRaise}
                  className="text-gray-500"
                />
                <p className="text-sm font-semibold text-gray-900 mt-0.5">
                  {formatPrice(project.targetAmount, project.currency)}
                </p>
              </div>

              <div>
                <LabelWithTooltip
                  label="Market Valuation"
                  tooltip={COINVEST_TERMS.valuation}
                  className="text-gray-500"
                />
                <p className="text-sm font-semibold text-gray-900 mt-0.5">
                  {project.propertyValuation
                    ? formatPrice(project.propertyValuation, project.currency)
                    : "On request"}
                </p>
              </div>

              <div>
                <LabelWithTooltip
                  label="Sponsor Equity"
                  tooltip={COINVEST_TERMS.vendorEquity}
                  className="text-gray-500"
                />
                <p className="text-sm font-semibold text-gray-900 mt-0.5">
                  {project.vendorEquityPercent !== null &&
                  project.vendorEquityPercent !== undefined
                    ? `${project.vendorEquityPercent}% retained`
                    : "0% retained"}
                </p>
              </div>

              <div>
                <LabelWithTooltip
                  label="Return Source"
                  tooltip={COINVEST_TERMS.returnSource}
                  className="text-gray-500"
                />
                <p className="text-sm font-semibold text-gray-900 mt-0.5">
                  {formatEnumLabel(project.returnType, "Rental & Appreciation")}
                </p>
              </div>

              <div>
                <LabelWithTooltip
                  label="Payout Schedule"
                  tooltip={COINVEST_TERMS.payoutSchedule}
                  className="text-gray-500"
                />
                <p className="text-sm font-semibold text-gray-900 mt-0.5">
                  {formatEnumLabel(project.payoutFrequency, "At Maturity")}
                </p>
              </div>

              <div>
                <LabelWithTooltip
                  label="Equity per Slot"
                  tooltip={COINVEST_TERMS.ownershipShare}
                  className="text-gray-500"
                />
                <p className="text-sm font-semibold text-gray-900 mt-0.5">
                  {(
                    100 / Math.max(1, Number(project.totalSlots || 1))
                  ).toFixed(2)}
                  % / slot
                </p>
              </div>

              <div>
                <LabelWithTooltip
                  label="Legal Structure"
                  tooltip={COINVEST_TERMS.legalStructure}
                  className="text-gray-500"
                />
                <p className="text-sm font-semibold text-gray-900 mt-0.5">
                  {formatEnumLabel(
                    project.legalStructure,
                    "Deed of Co-Ownership"
                  )}
                </p>
              </div>

              <div>
                <LabelWithTooltip
                  label="Title Type"
                  tooltip={COINVEST_TERMS.titleDocument}
                  className="text-gray-500"
                />
                <p className="text-sm font-semibold text-gray-900 mt-0.5">
                  {project.titleDocumentType || "Disclosed to legal"}
                </p>
              </div>

              <div>
                <LabelWithTooltip
                  label="Funding Protection"
                  tooltip={COINVEST_TERMS.minFundingRule}
                  className="text-gray-500"
                />
                <p className="text-sm font-semibold text-gray-900 mt-0.5">
                  {project.minimumFundingRule === "FLEXIBLE"
                    ? "Sponsor backstopped"
                    : "100% or full refund"}
                </p>
              </div>
            </div>

            <p className="pt-2 border-t border-gray-200/70 text-[11px] text-gray-500">
              Projected returns are shown net of routine property management and
              administration expenses
              {project.managementFeePercent
                ? ` (${project.managementFeePercent}% p.a. factored into projections)`
                : ""}
              .
            </p>
          </div>

          {/* Title Verification & Public Documents */}
          <div className="p-4 sm:p-5 rounded-xl border border-gray-200 bg-white space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                <LabelWithTooltip
                  label="Due Diligence & Documents"
                  tooltip={COINVEST_TERMS.confidentialDocs}
                />
              </h3>
              {project.titleVerified && (
                <span className="text-xs font-medium text-emerald-700">
                  Registry verified
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {[
                {
                  label: "Primary Title Deed on File",
                  ok: Boolean(verif?.hasTitleDoc || project.titleVerified),
                },
                {
                  label: "Land Registry Title Verification",
                  ok: Boolean(project.titleVerified),
                },
                {
                  label: "Registered Survey Plan on File",
                  ok: Boolean(verif?.hasSurveyPlan),
                },
                {
                  label: "Independent Valuation Report",
                  ok: Boolean(verif?.hasValuationReport),
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-2 text-gray-700"
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                      item.ok
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-gray-100 text-gray-400"
                    }`}
                  >
                    {item.ok ? (
                      <Check className="h-2.5 w-2.5 stroke-[2.5]" />
                    ) : (
                      <Clock className="h-2.5 w-2.5" />
                    )}
                  </span>
                  <span className={item.ok ? "text-gray-800" : "text-gray-400"}>
                    {item.label}
                  </span>
                </div>
              ))}
            </div>

            {publicDocs.length > 0 && (
              <div className="pt-3 border-t border-gray-100 space-y-2">
                <p className="text-xs text-gray-500">Downloadable files</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {publicDocs.map((doc) => (
                    <a
                      key={doc.id}
                      href={doc.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100/80 px-3 py-2 text-xs font-medium text-gray-800 transition-colors"
                    >
                      <span className="inline-flex items-center gap-2 truncate">
                        <FileText className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                        <span className="truncate">{doc.label}</span>
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Exit Strategy & Risk Notes */}
          <div className="p-4 sm:p-5 rounded-xl bg-gray-50 border border-gray-200/80 space-y-4">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                <LabelWithTooltip
                  label="Exit Strategy"
                  tooltip={COINVEST_TERMS.exitStrategy}
                />
              </h3>
              <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                {project.exitStrategy ||
                  (project.holdingPeriodMonths
                    ? `Co-owners hold fractional equity for ${project.holdingPeriodMonths} months, after which net rental and sale proceeds are distributed pro-rata according to slot ownership.`
                    : "Pro-rata distribution of net rental income and capital proceeds upon asset disposal or refinancing.")}
              </p>
            </div>

            <div className="pt-3 border-t border-gray-200/80">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                <LabelWithTooltip
                  label="Risk Notes"
                  tooltip={COINVEST_TERMS.riskDisclosure}
                />
              </h3>
              <p className="text-xs text-gray-600 leading-relaxed whitespace-pre-line">
                {project.riskDisclosure ||
                  "Real estate co-investments are illiquid during the holding period. Projected yields and property appreciation depend on market demand, occupancy rates, and timely project execution."}
              </p>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (5 cols): Header, Price, Specs, Calculator, CTA, Sponsor */}
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="space-y-4">
            {/* Badges — matches ProductDetails & PropertyDetails */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-primary/10 text-primary">
                {project.propertyType || "Real Estate"}
              </span>
              {project.developmentStage && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-700">
                  <span>{formatEnumLabel(project.developmentStage)}</span>
                  <TermTooltip text={COINVEST_TERMS.developmentStage} />
                </span>
              )}
              <span
                className={`px-2.5 py-1 rounded-md text-xs font-semibold uppercase ${
                  project.status === "OPEN"
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : project.status === "PENDING_REVIEW"
                      ? "bg-amber-50 text-amber-700 border border-amber-200"
                      : "bg-gray-100 text-gray-700 border border-gray-200"
                }`}
              >
                {project.status.replace(/_/g, " ")}
              </span>
            </div>

            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
                {project.title}
              </h1>
              {locationDisplay && (
                <p className="text-sm text-gray-500 mt-1">{locationDisplay}</p>
              )}
            </div>

            {/* Price & Funding Box — matches PropertyDetails Listing Price box */}
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200/80 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-gray-500 mb-0.5">
                    <LabelWithTooltip
                      label="Slot Price"
                      tooltip={COINVEST_TERMS.pricePerSlot}
                    />
                  </p>
                  <p className="text-2xl font-bold text-primary tracking-tight">
                    {formatPrice(project.pricePerSlot, project.currency)}
                    <span className="text-sm font-normal text-gray-500 ml-1">
                      / slot
                    </span>
                  </p>
                </div>

                {project.titleVerified && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <span>Title Verified</span>
                    <TermTooltip
                      text={COINVEST_TERMS.titleVerified}
                      className="text-emerald-600 hover:text-emerald-800"
                    />
                  </span>
                )}
              </div>

              <div className="pt-2.5 border-t border-gray-200/80 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-gray-600">
                  <span>
                    Raised:{" "}
                    <strong className="text-gray-900">
                      {formatPrice(raised, project.currency)}
                    </strong>
                  </span>
                  <span>
                    {progress}% of {formatPrice(target, project.currency)}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-gray-200 overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Feature Row — matches ProductDetails lines 525-596 */}
          <div className="my-5 grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded-xl border border-gray-200 bg-white text-xs text-gray-600">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-gray-400 shrink-0" />
              <div>
                <p className="text-[10px] uppercase text-gray-400">Slots</p>
                <p className="font-semibold text-gray-800">
                  {project.availableSlots} / {project.totalSlots} left
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Percent className="w-4 h-4 text-gray-400 shrink-0" />
              <div>
                <p className="text-[10px] uppercase text-gray-400">
                  <LabelWithTooltip
                    label="Est. Net ROI"
                    tooltip={`${COINVEST_TERMS.expectedRoi} ${COINVEST_TERMS.roiBasis}`}
                  />
                </p>
                <p className="font-semibold text-gray-800">
                  {project.expectedRoiPercent !== null &&
                  project.expectedRoiPercent !== undefined
                    ? `${project.expectedRoiPercent}% ${
                        project.roiBasis === "TOTAL_PERIOD" ? "total" : "p.a."
                      }`
                    : "Market"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-gray-400 shrink-0" />
              <div>
                <p className="text-[10px] uppercase text-gray-400">
                  <LabelWithTooltip
                    label="Holding"
                    tooltip={COINVEST_TERMS.holdingPeriod}
                  />
                </p>
                <p className="font-semibold text-gray-800">
                  {project.holdingPeriodMonths
                    ? `${project.holdingPeriodMonths} months`
                    : "Flexible"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-gray-400 shrink-0" />
              <div>
                <p className="text-[10px] uppercase text-gray-400">Co-Owners</p>
                <p className="font-semibold text-gray-800">
                  {coOwnerCount} active
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-gray-400 shrink-0" />
              <div>
                <p className="text-[10px] uppercase text-gray-400">
                  <LabelWithTooltip
                    label="Min / Max"
                    tooltip={COINVEST_TERMS.minMaxSlots}
                  />
                </p>
                <p className="font-semibold text-gray-800">
                  {minSlots} – {project.maxSlotsPerInvestor || project.totalSlots} slots
                </p>
              </div>
            </div>

            {project.fundingDeadline && (
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-gray-400 shrink-0" />
                <div>
                  <p className="text-[10px] uppercase text-gray-400">
                    <LabelWithTooltip
                      label="Closes"
                      tooltip={COINVEST_TERMS.fundingDeadline}
                    />
                  </p>
                  <p className="font-semibold text-gray-800">
                    {formatDate(project.fundingDeadline)}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Moderation Notice for Owner/Admin */}
          {project.status !== "OPEN" && isOwnerOrAdmin && (
            <div className="mb-5 p-3.5 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-700 space-y-1">
              <p>
                Moderation Status:{" "}
                <span className="font-semibold uppercase text-gray-900">
                  {project.status.replace(/_/g, " ")}
                </span>
              </p>
              {project.reviewNote && (
                <p className="text-gray-600">
                  Note: <span className="font-medium">{project.reviewNote}</span>
                </p>
              )}
            </div>
          )}

          {/* Slot Calculator */}
          <div className="mb-5 p-4 rounded-xl border border-gray-200 bg-white space-y-3">
            <CustomInput
              label={
                <LabelWithTooltip
                  label={`Select Slots (${minSlots} – ${maxSlots})`}
                  tooltip={COINVEST_TERMS.slot}
                />
              }
              type="number"
              min={minSlots}
              max={maxSlots}
              value={String(safeSlots)}
              onChange={(e) => {
                const v = Number(e.target.value) || minSlots;
                setEstimatorSlots(Math.max(minSlots, Math.min(maxSlots, v)));
              }}
            />

            <div className="space-y-1.5 text-xs pt-1 text-gray-600">
              <div className="flex justify-between">
                <LabelWithTooltip
                  label="Ownership Share"
                  tooltip={COINVEST_TERMS.ownershipShare}
                />
                <span className="font-semibold text-gray-900">
                  {estimatedSharePct}%
                </span>
              </div>
              <div className="flex justify-between">
                <span>Total Amount</span>
                <span className="font-semibold text-gray-900">
                  {formatPrice(estimatedCost, project.currency)}
                </span>
              </div>
              {projection.estimatedGain !== null &&
                projection.projectedTotal !== null && (
                  <div className="flex justify-between pt-1.5 border-t border-gray-100 text-gray-900 font-semibold">
                    <LabelWithTooltip
                      label="Est. Value at Exit"
                      tooltip={COINVEST_TERMS.projectedExitValue}
                    />
                    <span className="text-emerald-700">
                      {formatPrice(projection.projectedTotal, project.currency)}
                    </span>
                  </div>
                )}
            </div>
          </div>

          {/* Primary Action */}
          <div className="mb-6">
            <CustomButton
              type="button"
              className="w-full"
              disabled={!canInvest}
              onClick={() => setShowCheckout(true)}
            >
              {canInvest
                ? `Acquire Slots — ${formatPrice(
                    estimatedCost,
                    project.currency
                  )}`
                : isDeadlinePassed
                  ? "Funding Window Closed"
                  : project.status === "OPEN"
                    ? "Fully Subscribed"
                    : `Status: ${project.status.replace(/_/g, " ")}`}
            </CustomButton>
          </div>

          {/* Sponsor Information — matches Sold By in ProductDetails */}
          {project.creator && (
            <div className="p-4 bg-gray-50 border border-gray-200/80 rounded-xl">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2.5">
                Listed By
              </h3>
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 bg-primary/10 text-primary rounded-full flex items-center justify-center text-xs font-bold shrink-0">
                  {getInitials(
                    project.creator.fullName ||
                      project.creator.email ||
                      "Sponsor"
                  )}
                </div>
                <div>
                  <p className="text-sm text-gray-900 font-semibold">
                    {project.creator.fullName || "Verified Sponsor"}
                  </p>
                  <p className="text-xs text-gray-500 capitalize">
                    {project.creator.role || "Sponsor"} • Listed{" "}
                    {formatDate(project.createdAt)}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <CoInvestCheckoutModal
        project={showCheckout ? project : null}
        onClose={() => setShowCheckout(false)}
        token={token || ""}
        initialSlots={safeSlots}
      />
    </div>
  );
}
