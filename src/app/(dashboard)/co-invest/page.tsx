"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useUser } from "@/hooks/useUser";
import { USER_ROLE } from "@/constants/user";
import { getPaymentCallbackUrl } from "@/constants/env";
import {
  createCoInvestmentProject,
  fetchCoInvestments,
  fetchMyCoInvestments,
  ICoInvestmentProject,
  ICoInvestmentShare,
  investInProject,
} from "@/services/co-investment.service";
import { initializeTransactionApi } from "@/services/payment.service";
import { formatPrice } from "@/lib/payment";
import { extractServerErrorMessage } from "@/lib/general";
import { toast } from "@/components/ui/use-toast";
import CustomButton from "@/components/buttons/CustomButton";
import CustomInput from "@/components/inputs/CustomInput";
import TextArea from "@/components/inputs/TextArea";
import CustomModal from "@/components/modal/CustomModal";
import EmptyState from "@/components/misc/Empty";
import {
  Building2,
  Calendar,
  MapPin,
  Percent,
  Plus,
  TrendingUp,
  Users,
} from "lucide-react";

export default function CoInvestPage() {
  const { user, token } = useUser();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<"explore" | "mine">("explore");
  const [selectedProject, setSelectedProject] =
    useState<ICoInvestmentProject | null>(null);
  const [slotsToBuy, setSlotsToBuy] = useState<number>(1);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Create offering form state
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [totalSlots, setTotalSlots] = useState("");
  const [expectedRoiPercent, setExpectedRoiPercent] = useState("");
  const [holdingPeriodMonths, setHoldingPeriodMonths] = useState("");

  const canCreateOffering =
    user?.role &&
    [
      USER_ROLE.LANDLORD,
      USER_ROLE.DEVELOPER,
      USER_ROLE.LAWYER,
      USER_ROLE.ADMIN,
    ].includes(user.role as any);

  const { data: projectsRes, isLoading: loadingProjects } = useQuery({
    queryKey: ["co-investments"],
    queryFn: () => fetchCoInvestments({ limit: 50 }),
  });

  const { data: myRes, isLoading: loadingMine } = useQuery({
    queryKey: ["my-co-investments"],
    queryFn: () => fetchMyCoInvestments(token || ""),
    enabled: !!token,
  });

  const projects: ICoInvestmentProject[] = projectsRes?.data?.data || [];
  const myShares: ICoInvestmentShare[] = myRes?.data?.shares || [];

  const refreshData = () => {
    queryClient.invalidateQueries({ queryKey: ["co-investments"] });
    queryClient.invalidateQueries({ queryKey: ["my-co-investments"] });
  };

  const createMutation = useMutation({
    mutationFn: () =>
      createCoInvestmentProject(token || "", {
        title: title.trim(),
        location: location.trim(),
        description: description.trim(),
        targetAmount: Number(targetAmount),
        totalSlots: Number(totalSlots),
        ...(expectedRoiPercent
          ? { expectedRoiPercent: Number(expectedRoiPercent) }
          : {}),
        ...(holdingPeriodMonths
          ? { holdingPeriodMonths: Number(holdingPeriodMonths) }
          : {}),
      }),
    onSuccess: () => {
      toast({
        title: "Co-Investment Offering Created",
        description: "Investors can now subscribe to slots in this property.",
        variant: "success",
      });
      setShowCreateModal(false);
      setTitle("");
      setLocation("");
      setDescription("");
      setTargetAmount("");
      setTotalSlots("");
      setExpectedRoiPercent("");
      setHoldingPeriodMonths("");
      refreshData();
    },
    onError: (err) => {
      toast({
        title: "Creation Failed",
        description:
          extractServerErrorMessage(err) ||
          "Could not create co-investment offering.",
        variant: "destructive",
      });
    },
  });

  const paystackMutation = useMutation({
    mutationFn: async () => {
      if (!selectedProject) throw new Error("No project selected");
      const amount =
        Math.round(Number(selectedProject.pricePerSlot) * slotsToBuy * 100) /
        100;
      return initializeTransactionApi(token || "", {
        type: "co_investment",
        amount,
        callbackUrl: getPaymentCallbackUrl("co_investment"),
        metadata: {
          projectId: selectedProject.id,
          slots: slotsToBuy,
        },
      });
    },
    onSuccess: (res) => {
      if (res?.data?.authorization_url) {
        setSelectedProject(null);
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

  const reserveMutation = useMutation({
    mutationFn: async () => {
      if (!selectedProject) throw new Error("No project selected");
      return investInProject(token || "", selectedProject.id, {
        slots: slotsToBuy,
      });
    },
    onSuccess: () => {
      toast({
        title: "Co-Ownership Slots Acquired",
        description: "Your fractional ownership share has been recorded.",
        variant: "success",
      });
      setSelectedProject(null);
      refreshData();
    },
    onError: (err) => {
      toast({
        title: "Investment Failed",
        description:
          extractServerErrorMessage(err) ||
          "Could not complete co-investment.",
        variant: "destructive",
      });
    },
  });

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      title.trim().length < 3 ||
      location.trim().length < 2 ||
      description.trim().length < 10 ||
      Number(targetAmount) <= 0 ||
      Number(totalSlots) < 2
    ) {
      toast({
        title: "Invalid Details",
        description:
          "Please fill in title, location, description (min 10 chars), positive target amount, and at least 2 slots.",
        variant: "destructive",
      });
      return;
    }
    createMutation.mutate();
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Co-Own & Co-Invest Properties
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Pool funds with other verified buyers to co-own residential or
            commercial real estate through fractional slots.
          </p>
        </div>

        {canCreateOffering && (
          <CustomButton
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="w-auto inline-flex items-center gap-2 px-4"
          >
            <Plus className="h-4 w-4" />
            <span>Create Co-Own Offering</span>
          </CustomButton>
        )}
      </div>

      <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setActiveTab("explore")}
          className={`rounded-lg px-4 py-1.5 text-xs sm:text-sm font-medium transition-colors ${
            activeTab === "explore"
              ? "bg-white text-slate-900 shadow-xs font-semibold"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Explore Co-Investment Offerings ({projects.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("mine")}
          className={`rounded-lg px-4 py-1.5 text-xs sm:text-sm font-medium transition-colors ${
            activeTab === "mine"
              ? "bg-white text-slate-900 shadow-xs font-semibold"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          My Co-Investments ({myShares.length})
        </button>
      </div>

      {activeTab === "explore" ? (
        loadingProjects ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
            Loading co-investment offerings...
          </div>
        ) : projects.length === 0 ? (
          <EmptyState
            title="No co-investment offerings yet"
            message="Active property co-ownership opportunities will appear here once published."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => {
              const target = Number(project.targetAmount) || 1;
              const raised = Number(project.amountRaised) || 0;
              const progress = Math.min(100, Math.round((raised / target) * 100));
              const coOwnerCount = new Set(
                (project.shares || []).map((s) => s.investorId)
              ).size;

              return (
                <div
                  key={project.id}
                  className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-primary">
                        <Building2 className="h-3.5 w-3.5" />
                        <span>Co-Ownership</span>
                      </span>
                      <span
                        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold uppercase ${
                          project.status === "OPEN"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {project.status}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-lg font-bold text-gray-900">
                        {project.title}
                      </h3>
                      <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span>{project.location}</span>
                      </p>
                    </div>

                    <p className="text-sm text-gray-600 line-clamp-3">
                      {project.description}
                    </p>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-500">Funding Progress</span>
                        <span className="font-semibold text-gray-900">
                          {progress}% ({formatPrice(raised, project.currency)} /{" "}
                          {formatPrice(target, project.currency)})
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full transition-all"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-gray-50 border border-gray-100 p-3 text-xs">
                      <div>
                        <span className="text-gray-500 block">Price / Slot</span>
                        <span className="font-bold text-primary">
                          {formatPrice(project.pricePerSlot, project.currency)}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-500 block">
                          Slots Available
                        </span>
                        <span className="font-semibold text-gray-900">
                          {project.availableSlots} / {project.totalSlots}
                        </span>
                      </div>
                      {project.expectedRoiPercent !== null &&
                        project.expectedRoiPercent !== undefined && (
                          <div className="flex items-center gap-1 text-emerald-700 font-semibold">
                            <TrendingUp className="h-3.5 w-3.5" />
                            <span>{project.expectedRoiPercent}% Est. ROI</span>
                          </div>
                        )}
                      {project.holdingPeriodMonths && (
                        <div className="flex items-center gap-1 text-gray-700 font-medium">
                          <Calendar className="h-3.5 w-3.5" />
                          <span>{project.holdingPeriodMonths} months</span>
                        </div>
                      )}
                      <div className="col-span-2 flex items-center gap-1 text-gray-600 pt-1 border-t border-gray-200/70">
                        <Users className="h-3.5 w-3.5" />
                        <span>{coOwnerCount} Co-Owner(s) participating</span>
                      </div>
                    </div>
                  </div>

                  <CustomButton
                    type="button"
                    disabled={
                      project.status !== "OPEN" || project.availableSlots < 1
                    }
                    onClick={() => {
                      setSelectedProject(project);
                      setSlotsToBuy(1);
                    }}
                  >
                    {project.status === "OPEN" && project.availableSlots > 0
                      ? "Buy Co-Ownership Slots"
                      : "Fully Funded"}
                  </CustomButton>
                </div>
              );
            })}
          </div>
        )
      ) : loadingMine ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500">
          Loading your co-investments...
        </div>
      ) : myShares.length === 0 ? (
        <EmptyState
          title="No co-investments yet"
          message="Acquire slots in any open property offering to see your fractional shares here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {myShares.map((share) => (
            <div
              key={share.id}
              className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-gray-900">
                    {share.project?.title || "Co-Investment Share"}
                  </h3>
                  {share.project?.location && (
                    <p className="text-xs text-gray-500 mt-0.5">
                      {share.project.location}
                    </p>
                  )}
                </div>
                <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  {share.status}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 rounded-xl bg-gray-50 p-3 text-xs">
                <div>
                  <span className="text-gray-500 block">Slots Owned</span>
                  <span className="font-bold text-gray-900">{share.slots}</span>
                </div>
                <div>
                  <span className="text-gray-500 block">Ownership</span>
                  <span className="font-bold text-primary flex items-center gap-0.5">
                    <Percent className="h-3 w-3" />
                    {Number(share.ownershipPercent).toFixed(2)}%
                  </span>
                </div>
                <div>
                  <span className="text-gray-500 block">Amount Paid</span>
                  <span className="font-bold text-gray-900">
                    {formatPrice(
                      share.amountPaid,
                      share.project?.currency || "NGN"
                    )}
                  </span>
                </div>
              </div>
              {share.paymentReference && (
                <p className="font-mono text-[11px] text-gray-400">
                  Ref: {share.paymentReference}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Buy Co-Ownership Slots Modal */}
      <CustomModal
        title={
          selectedProject
            ? `Co-Invest in ${selectedProject.title}`
            : "Buy Co-Ownership Slots"
        }
        isShown={!!selectedProject}
        setIsShown={(open) => {
          if (!open) setSelectedProject(null);
        }}
        contentClass="max-w-md"
      >
        {selectedProject && (
          <div className="space-y-4">
            <div className="rounded-xl bg-gray-50 border border-gray-200 p-4 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-gray-600">Price Per Slot</span>
                <span className="font-semibold text-gray-900">
                  {formatPrice(
                    selectedProject.pricePerSlot,
                    selectedProject.currency
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Available Slots</span>
                <span className="font-semibold text-gray-900">
                  {selectedProject.availableSlots} of{" "}
                  {selectedProject.totalSlots}
                </span>
              </div>
            </div>

            <CustomInput
              label="Number of Slots"
              type="number"
              min={1}
              max={selectedProject.availableSlots}
              value={String(slotsToBuy)}
              onChange={(e) => {
                const val = Math.max(
                  1,
                  Math.min(
                    selectedProject.availableSlots,
                    Number(e.target.value) || 1
                  )
                );
                setSlotsToBuy(val);
              }}
            />

            <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-4 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-sky-900">Ownership Share</span>
                <span className="font-bold text-primary">
                  {(
                    (slotsToBuy / Number(selectedProject.totalSlots || 1)) *
                    100
                  ).toFixed(2)}
                  %
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="font-medium text-sky-900">Total Cost</span>
                <span className="font-bold text-gray-900">
                  {formatPrice(
                    Number(selectedProject.pricePerSlot) * slotsToBuy,
                    selectedProject.currency
                  )}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 pt-2">
              <CustomButton
                type="button"
                loading={paystackMutation.isPending}
                onClick={() => paystackMutation.mutate()}
              >
                Pay via Paystack
              </CustomButton>
              <CustomButton
                type="button"
                variant="outline"
                loading={reserveMutation.isPending}
                onClick={() => reserveMutation.mutate()}
              >
                Reserve Slots Directly
              </CustomButton>
            </div>
          </div>
        )}
      </CustomModal>

      {/* Create Co-Own Offering Modal */}
      <CustomModal
        title="Create Co-Own / Co-Invest Offering"
        isShown={showCreateModal}
        setIsShown={setShowCreateModal}
        contentClass="max-w-lg"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <CustomInput
            label="Project Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Lekki Phase 1 Co-Owned Duplex"
          />
          <CustomInput
            label="Location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. Lekki, Lagos"
          />
          <TextArea
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the property, co-ownership terms, and projected returns..."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <CustomInput
              label="Target Amount (NGN)"
              type="number"
              min={1}
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              placeholder="e.g. 50000000"
            />
            <CustomInput
              label="Total Slots"
              type="number"
              min={2}
              value={totalSlots}
              onChange={(e) => setTotalSlots(e.target.value)}
              placeholder="e.g. 20"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <CustomInput
              label="Expected ROI (%)"
              type="number"
              min={0}
              step="0.1"
              value={expectedRoiPercent}
              onChange={(e) => setExpectedRoiPercent(e.target.value)}
              placeholder="e.g. 18"
            />
            <CustomInput
              label="Holding Period (Months)"
              type="number"
              min={1}
              value={holdingPeriodMonths}
              onChange={(e) => setHoldingPeriodMonths(e.target.value)}
              placeholder="e.g. 12"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <CustomButton
              type="button"
              variant="secondary"
              onClick={() => setShowCreateModal(false)}
            >
              Cancel
            </CustomButton>
            <CustomButton type="submit" loading={createMutation.isPending}>
              Publish Offering
            </CustomButton>
          </div>
        </form>
      </CustomModal>
    </div>
  );
}
