"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useUser } from "@/hooks/useUser";
import { USER_ROLE } from "@/constants/user";
import {
  fetchCoInvestments,
  fetchMyCoInvestments,
  ICoInvestmentProject,
  ICoInvestmentShare,
} from "@/services/co-investment.service";
import { formatPrice } from "@/lib/payment";
import { formatDate } from "@/lib/date";
import { normalizeMediaUrl } from "@/lib/files";
import { cn } from "@/lib/utils";
import CustomButton from "@/components/buttons/CustomButton";
import SearchInput from "@/components/inputs/SearchInput";
import EmptyState from "@/components/misc/Empty";
import CreateCoInvestmentModal from "@/components/co-invest/CreateCoInvestmentModal";
import {
  COINVEST_TERMS,
  LabelWithTooltip,
  TermTooltip,
} from "@/components/co-invest/TermTooltip";
import { Building2, Clock, Layers, MapPin, Plus, Users } from "lucide-react";

function getModerationPill(status: string) {
  switch (status) {
    case "OPEN":
      return "bg-emerald-600 text-white";
    case "PENDING_REVIEW":
      return "bg-amber-500 text-white";
    case "REJECTED":
    case "CANCELLED":
      return "bg-red-600 text-white";
    default:
      return "bg-gray-700 text-white";
  }
}

function getInlineStatusBadge(status: string) {
  switch (status) {
    case "OPEN":
    case "ACTIVE":
      return "bg-emerald-50 text-emerald-700 border border-emerald-200";
    case "PENDING_REVIEW":
    case "PENDING":
      return "bg-amber-50 text-amber-700 border border-amber-200";
    case "REJECTED":
    case "CANCELLED":
      return "bg-red-50 text-red-700 border border-red-200";
    default:
      return "bg-gray-100 text-gray-700 border border-gray-200";
  }
}

const CoInvestmentCard: React.FC<{
  project: ICoInvestmentProject;
  showStatusBadge?: boolean;
}> = ({ project, showStatusBadge }) => {
  const target = Number(project.targetAmount) || 1;
  const raised = Number(project.amountRaised) || 0;
  const progress = Math.min(100, Math.round((raised / target) * 100));
  const coOwnerCount = new Set(
    (project.shares || []).map((s) => s.investorId)
  ).size;

  const rawCover =
    project.imageUrl ||
    project.galleryUrls?.[0] ||
    project.property?.defaultImageUrl ||
    null;
  const coverImage = rawCover ? normalizeMediaUrl(rawCover) : null;

  return (
    <Link
      href={`/co-invest/${project.id}`}
      className="group flex flex-col rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm hover:shadow-md hover:border-gray-300 transition-all duration-200"
    >
      {/* Image Header — matches PropertyCard & ProductCard */}
      <div className="relative h-52 w-full overflow-hidden bg-gray-100">
        {coverImage ? (
          <Image
            alt={project.title || "Property image"}
            width={400}
            height={240}
            src={coverImage}
            className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        ) : (
          <div className="h-full w-full flex flex-col items-center justify-center text-gray-400 gap-1.5">
            <Building2 className="w-8 h-8 stroke-[1.5]" />
            <span className="text-xs">No image available</span>
          </div>
        )}

        {/* Top Left Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          <span className="bg-grey9/85 backdrop-blur-sm text-white text-[11px] font-medium px-2.5 py-1 rounded-md capitalize">
            {project.propertyType || "Co-Ownership"}
          </span>
          {project.titleVerified && (
            <span className="bg-white/95 backdrop-blur-sm text-gray-900 border border-gray-200/80 text-[11px] font-semibold px-2.5 py-1 rounded-md shadow-sm">
              Verified Title
            </span>
          )}
        </div>

        {/* Top Right Status */}
        {(showStatusBadge || project.status !== "OPEN") && (
          <div className="absolute top-3 right-3">
            <span
              className={cn(
                "text-[11px] px-2.5 py-1 rounded-md font-semibold uppercase tracking-wide shadow-sm",
                getModerationPill(project.status)
              )}
            >
              {project.status.replace(/_/g, " ")}
            </span>
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-baseline justify-between gap-2 mb-1.5">
            <p className="text-lg font-bold text-primary tracking-tight">
              {formatPrice(project.pricePerSlot, project.currency)}
              <span className="text-xs font-normal text-gray-500 ml-1">
                / slot
              </span>
            </p>

            {project.expectedRoiPercent !== null &&
              project.expectedRoiPercent !== undefined && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded shrink-0">
                  <span>
                    {project.expectedRoiPercent}%{" "}
                    {project.roiBasis === "TOTAL_PERIOD" ? "ROI" : "p.a."}
                  </span>
                  <TermTooltip
                    text={`${COINVEST_TERMS.expectedRoi} ${COINVEST_TERMS.roiBasis}`}
                  />
                </span>
              )}
          </div>

          <h3 className="font-semibold text-gray-900 text-base line-clamp-1 group-hover:text-primary transition-colors">
            {project.title}
          </h3>

          <div className="mt-1.5 flex items-center gap-1 text-xs text-gray-500">
            <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
            <span className="line-clamp-1">{project.location}</span>
          </div>

          {/* Slim Funding Bar */}
          <div className="mt-3.5 space-y-1">
            <div className="flex items-center justify-between text-[11px] text-gray-500">
              <span>{progress}% funded</span>
              <span className="font-medium text-gray-700">
                {formatPrice(raised, project.currency)} /{" "}
                {formatPrice(target, project.currency)}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-gray-100 overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {showStatusBadge && project.reviewNote && (
            <p className="mt-2.5 text-xs text-gray-600 bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-1.5 line-clamp-2">
              <span className="font-semibold text-gray-800">Review note: </span>
              {project.reviewNote}
            </p>
          )}
        </div>

        {/* Footer Specs — matches PropertyCard / ProductCard */}
        <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between gap-3 text-xs text-gray-600">
          <div className="inline-flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-gray-400 shrink-0" />
            <span>
              <strong className="font-semibold text-gray-800">
                {project.availableSlots}
              </strong>
              /{project.totalSlots} slots
            </span>
            <TermTooltip text={COINVEST_TERMS.slot} />
          </div>

          {project.holdingPeriodMonths ? (
            <div className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-gray-400 shrink-0" />
              <span>
                <strong className="font-semibold text-gray-800">
                  {project.holdingPeriodMonths}
                </strong>{" "}
                mo
              </span>
              <TermTooltip text={COINVEST_TERMS.holdingPeriod} />
            </div>
          ) : null}

          <div className="inline-flex items-center gap-1">
            <Users className="w-3.5 h-3.5 text-gray-400 shrink-0" />
            <span>
              <strong className="font-semibold text-gray-800">
                {coOwnerCount}
              </strong>{" "}
              {coOwnerCount === 1 ? "owner" : "owners"}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
};

export default function CoInvestPage() {
  const { user, token } = useUser();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<"explore" | "mine" | "created">(
    "explore"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);

  const canCreateOffering = Boolean(
    user?.role &&
      [
        USER_ROLE.LANDLORD,
        USER_ROLE.DEVELOPER,
        USER_ROLE.LAWYER,
        USER_ROLE.ADMIN,
      ].includes(user.role as any)
  );

  const isAdmin = user?.role === USER_ROLE.ADMIN;

  const { data: projectsRes, isLoading: loadingProjects } = useQuery({
    queryKey: ["co-investments"],
    queryFn: () => fetchCoInvestments({ limit: 50 }),
  });

  const { data: myRes, isLoading: loadingMine } = useQuery({
    queryKey: ["my-co-investments"],
    queryFn: () => fetchMyCoInvestments(token || ""),
    enabled: !!token,
  });

  const projects = useMemo<ICoInvestmentProject[]>(
    () => projectsRes?.data?.data || [],
    [projectsRes]
  );
  const myShares: ICoInvestmentShare[] = myRes?.data?.shares || [];
  const myCreatedProjects: ICoInvestmentProject[] =
    myRes?.data?.createdProjects || [];

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.title?.toLowerCase().includes(q) ||
        p.location?.toLowerCase().includes(q) ||
        p.propertyType?.toLowerCase().includes(q)
    );
  }, [projects, searchQuery]);

  const refreshData = () => {
    queryClient.invalidateQueries({ queryKey: ["co-investments"] });
    queryClient.invalidateQueries({ queryKey: ["my-co-investments"] });
  };

  return (
    <div className="space-y-6">
      {/* Unified Header — matches SearchProperties & TabbedListingView */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-200 shadow-2xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="font-bold text-xl sm:text-2xl text-gray-900 tracking-tight">
              Co-Investments
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              Browse verified fractional property offerings, review title and
              return terms, and track your co-ownership slots.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="inline-flex items-center gap-1 bg-gray-100 p-1 rounded-xl overflow-x-auto max-w-full">
              <button
                type="button"
                onClick={() => setActiveTab("explore")}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all whitespace-nowrap cursor-pointer",
                  activeTab === "explore"
                    ? "bg-white text-gray-900 shadow-2xs font-semibold"
                    : "text-gray-600 hover:text-gray-900"
                )}
              >
                Offerings ({projects.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("mine")}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all whitespace-nowrap cursor-pointer",
                  activeTab === "mine"
                    ? "bg-white text-gray-900 shadow-2xs font-semibold"
                    : "text-gray-600 hover:text-gray-900"
                )}
              >
                My Slots ({myShares.length})
              </button>
              {canCreateOffering && (
                <button
                  type="button"
                  onClick={() => setActiveTab("created")}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all whitespace-nowrap cursor-pointer",
                    activeTab === "created"
                      ? "bg-white text-gray-900 shadow-2xs font-semibold"
                      : "text-gray-600 hover:text-gray-900"
                  )}
                >
                  My Listings ({myCreatedProjects.length})
                </button>
              )}
            </div>

            {canCreateOffering && (
              <CustomButton
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="w-auto inline-flex items-center gap-1.5 px-4 py-2 text-sm"
              >
                <Plus className="w-4 h-4" />
                <span>New Offering</span>
              </CustomButton>
            )}
          </div>
        </div>

        {activeTab === "explore" && (
          <div className="flex items-center w-full gap-2.5 pt-1">
            <SearchInput
              placeholder="Search offerings by title, location, or property type..."
              wrapperClass="w-full"
              inputClass="bg-white h-11"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        )}
      </div>

      {/* Main Content Container — matches TabbedListingView */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-2xs">
        {activeTab === "explore" &&
          (loadingProjects ? (
            <div className="py-10 text-center text-sm text-gray-500">
              Loading offerings...
            </div>
          ) : filteredProjects.length === 0 ? (
            <EmptyState
              title="No co-investment offerings found"
              message={
                searchQuery
                  ? "No offerings match your search criteria."
                  : "Verified property co-ownership listings will appear here once published."
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProjects.map((project) => (
                <CoInvestmentCard key={project.id} project={project} />
              ))}
            </div>
          ))}

        {activeTab === "mine" &&
          (loadingMine ? (
            <div className="py-10 text-center text-sm text-gray-500">
              Loading your slots...
            </div>
          ) : myShares.length === 0 ? (
            <EmptyState
              title="No co-investment slots yet"
              message="Select an offering to review its terms and acquire fractional co-ownership slots."
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {myShares.map((share) => (
                <Link
                  key={share.id}
                  href={`/co-invest/${share.projectId}`}
                  className="group flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-4 shadow-sm hover:shadow-md hover:border-gray-300 transition-all"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2 mb-1.5">
                      <p className="text-base font-bold text-primary">
                        {formatPrice(
                          share.amountPaid || 0,
                          share.project?.currency || "NGN"
                        )}
                      </p>
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded text-[11px] font-semibold uppercase",
                          getInlineStatusBadge(share.status)
                        )}
                      >
                        {share.status}
                      </span>
                    </div>

                    <h3 className="font-semibold text-gray-900 group-hover:text-primary transition-colors line-clamp-1">
                      {share.project?.title || "Co-Investment Share"}
                    </h3>

                    {share.project?.location && (
                      <p className="text-xs text-gray-500 mt-1 line-clamp-1">
                        {share.project.location}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between gap-3 text-xs text-gray-600">
                    <div>
                      <LabelWithTooltip
                        label="Slots:"
                        tooltip={COINVEST_TERMS.slot}
                        className="text-gray-500 mr-1"
                      />
                      <strong className="font-semibold text-gray-800">
                        {share.slots}
                      </strong>
                    </div>

                    <div>
                      <LabelWithTooltip
                        label="Equity:"
                        tooltip={COINVEST_TERMS.ownershipShare}
                        className="text-gray-500 mr-1"
                      />
                      <strong className="font-semibold text-gray-800">
                        {Number(share.ownershipPercent).toFixed(2)}%
                      </strong>
                    </div>

                    <span className="text-[11px] text-gray-400">
                      {formatDate(share.createdAt)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ))}

        {activeTab === "created" &&
          canCreateOffering &&
          (loadingMine ? (
            <div className="py-10 text-center text-sm text-gray-500">
              Loading your listings...
            </div>
          ) : myCreatedProjects.length === 0 ? (
            <EmptyState
              title="No listings submitted yet"
              message="Upload a property co-ownership offering with title and valuation documents for review."
              actionButton={
                <CustomButton
                  type="button"
                  onClick={() => setShowCreateModal(true)}
                  className="w-auto inline-flex items-center gap-1.5 px-5 py-2.5 text-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Offering</span>
                </CustomButton>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {myCreatedProjects.map((proj) => (
                <CoInvestmentCard
                  key={proj.id}
                  project={proj}
                  showStatusBadge
                />
              ))}
            </div>
          ))}
      </div>

      <CreateCoInvestmentModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        token={token || ""}
        isAdmin={isAdmin}
        onSuccess={refreshData}
      />
    </div>
  );
}
