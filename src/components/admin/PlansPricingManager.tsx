"use client";

import React, { useMemo, useState, useTransition } from "react";
import { IAdminPlan } from "@/interface/admin";
import {
  createPlanAction,
  deletePlanAction,
  updatePlanAction,
} from "@/actions/admin-flexibility";
import { formatPrice } from "@/lib/payment";
import { showToaster } from "@/lib/general";
import CustomButton from "../buttons/CustomButton";
import {
  Check,
  Edit3,
  Plus,
  Sparkles,
  Trash2,
  Video,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";

interface Props {
  plans: IAdminPlan[];
  durations: number[];
}

interface PlanFormState {
  id?: string;
  name: string;
  description: string;
  price: string;
  currency: string;
  duration: string;
  order: string;
  discountPercentage: string;
  unlimitedPosts: boolean;
  postLimit: string;
  rankPriority: string;
  frontPageEligible: boolean;
  allowVideo: boolean;
  isPopular: boolean;
  isActive: boolean;
  featuresText: string;
}

const EMPTY_FORM: PlanFormState = {
  name: "",
  description: "",
  price: "15000",
  currency: "NGN",
  duration: "1",
  order: "2",
  discountPercentage: "0",
  unlimitedPosts: false,
  postLimit: "30",
  rankPriority: "3",
  frontPageEligible: false,
  allowVideo: true,
  isPopular: false,
  isActive: true,
  featuresText: "30 posts a month.\nEnhanced listing visibility.\nVideo upload capability.",
};

export default function PlansPricingManager({ plans, durations }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selectedDuration, setSelectedDuration] = useState<string>("all");
  const [editingPlan, setEditingPlan] = useState<PlanFormState | null>(null);

  const filteredPlans = useMemo(() => {
    if (selectedDuration === "all") return plans;
    return plans.filter((p) => String(p.duration) === selectedDuration);
  }, [plans, selectedDuration]);

  const openCreateModal = () => {
    setEditingPlan({ ...EMPTY_FORM });
  };

  const openEditModal = (plan: IAdminPlan) => {
    const isUnlimited = plan.postLimit === null || plan.postLimit === undefined;
    setEditingPlan({
      id: plan.id,
      name: plan.name || "",
      description: plan.description || "",
      price: String(plan.price ?? 0),
      currency: plan.currency || "NGN",
      duration: String(plan.duration ?? 1),
      order: String(plan.order ?? 1),
      discountPercentage: String(plan.discountPercentage ?? 0),
      unlimitedPosts: isUnlimited && plan.name?.toUpperCase() === "BRONZE" ? true : plan.postLimit === null,
      postLimit:
        plan.postLimit !== null && plan.postLimit !== undefined
          ? String(plan.postLimit)
          : "30",
      rankPriority: String(plan.rankPriority ?? 3),
      frontPageEligible: Boolean(plan.frontPageEligible),
      allowVideo: plan.allowVideo !== false,
      isPopular: Boolean(plan.isPopular),
      isActive: plan.isActive !== false,
      featuresText: Array.isArray(plan.features)
        ? plan.features.join("\n")
        : "",
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan) return;

    const features = editingPlan.featuresText
      .split("\n")
      .map((f) => f.trim())
      .filter(Boolean);

    if (!editingPlan.name.trim()) {
      showToaster("Plan name is required", "destructive");
      return;
    }
    if (features.length === 0) {
      showToaster("Add at least one plan feature", "destructive");
      return;
    }

    const payload = {
      name: editingPlan.name.trim().toUpperCase(),
      description: editingPlan.description.trim() || null,
      price: Math.max(0, Number(editingPlan.price) || 0),
      currency: editingPlan.currency || "NGN",
      duration: Math.max(1, Math.floor(Number(editingPlan.duration) || 1)),
      order: Math.max(0, Math.floor(Number(editingPlan.order) || 0)),
      discountPercentage: Math.min(
        100,
        Math.max(0, Number(editingPlan.discountPercentage) || 0)
      ),
      postLimit: editingPlan.unlimitedPosts
        ? null
        : Math.max(0, Math.floor(Number(editingPlan.postLimit) || 0)),
      rankPriority: Math.min(
        10,
        Math.max(1, Math.floor(Number(editingPlan.rankPriority) || 3))
      ),
      frontPageEligible: editingPlan.frontPageEligible,
      allowVideo: editingPlan.allowVideo,
      isPopular: editingPlan.isPopular,
      isActive: editingPlan.isActive,
      features,
    };

    startTransition(async () => {
      const res: any = editingPlan.id
        ? await updatePlanAction(editingPlan.id, payload)
        : await createPlanAction(payload);

      if (res?.success === false || res?.requestFail) {
        showToaster(res?.message || "Failed to save subscription plan", "destructive");
        return;
      }

      showToaster(
        editingPlan.id
          ? "Subscription plan updated successfully"
          : "New subscription plan created",
        "success"
      );
      setEditingPlan(null);
      router.refresh();
    });
  };

  const handleToggleActive = (plan: IAdminPlan) => {
    startTransition(async () => {
      const res: any = await updatePlanAction(plan.id, {
        isActive: !plan.isActive,
      });
      if (res?.success === false || res?.requestFail) {
        showToaster(res?.message || "Failed to update plan status", "destructive");
        return;
      }
      showToaster(
        plan.isActive ? `${plan.name} hidden from new buyers` : `${plan.name} activated`,
        "success"
      );
      router.refresh();
    });
  };

  const handleDelete = (plan: IAdminPlan) => {
    if (
      !window.confirm(
        `Delete or deactivate "${plan.name} (${plan.duration}m)"? Plans with historical subscribers will be safely deactivated instead of hard-deleted.`
      )
    ) {
      return;
    }

    startTransition(async () => {
      const res: any = await deletePlanAction(plan.id);
      if (res?.success === false || res?.requestFail) {
        showToaster(res?.message || "Failed to delete plan", "destructive");
        return;
      }
      showToaster(res?.message || "Plan removed", "success");
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-gray-200 rounded-2xl p-5 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedDuration("all")}
            className={cn(
              "px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
              selectedDuration === "all"
                ? "bg-primary text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            )}
          >
            All Cycles ({plans.length})
          </button>
          {durations.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setSelectedDuration(String(d))}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                selectedDuration === String(d)
                  ? "bg-primary text-white"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              )}
            >
              {d === 1 ? "1 Month" : `${d} Months`}
            </button>
          ))}
        </div>

        <CustomButton
          type="button"
          variant="primary"
          className="w-auto px-4 py-2 text-xs sm:text-sm"
          onClick={openCreateModal}
        >
          <span className="inline-flex items-center gap-1.5">
            <Plus className="w-4 h-4" />
            Create Plan / Billing Cycle
          </span>
        </CustomButton>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredPlans.map((plan) => {
          const discount = Number(plan.discountPercentage || 0);
          const effectivePrice =
            discount > 0
              ? Math.round(plan.price * (1 - discount / 100) * 100) / 100
              : plan.price;

          return (
            <div
              key={plan.id}
              className={cn(
                "rounded-2xl border bg-white p-5 shadow-2xs flex flex-col justify-between transition-all",
                plan.isActive === false
                  ? "border-dashed border-gray-300 opacity-75"
                  : plan.isPopular
                    ? "border-2 border-primary"
                    : "border-gray-200"
              )}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-base font-bold text-gray-900">
                        {plan.name}
                      </h3>
                      <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600">
                        {plan.duration === 1 ? "1 mo" : `${plan.duration} mos`}
                      </span>
                      {plan.isPopular && (
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                          Recommended
                        </span>
                      )}
                      {plan.isActive === false && (
                        <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                          Inactive
                        </span>
                      )}
                    </div>
                    {plan.description && (
                      <p className="text-xs text-gray-500 mt-1">
                        {plan.description}
                      </p>
                    )}
                  </div>

                  <div className="text-right text-xs text-gray-500">
                    <span className="font-semibold text-gray-800">
                      {plan.activeSubscribers ?? 0}
                    </span>{" "}
                    active
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-baseline gap-2 pb-4 border-b border-gray-100">
                  <span className="text-2xl font-bold text-gray-900">
                    {formatPrice(effectivePrice, plan.currency || "NGN")}
                  </span>
                  {discount > 0 && (
                    <>
                      <span className="text-xs text-gray-400 line-through">
                        {formatPrice(plan.price, plan.currency || "NGN")}
                      </span>
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        -{discount}%
                      </span>
                    </>
                  )}
                </div>

                {/* Entitlement Pills */}
                <div className="mt-4 flex flex-wrap gap-1.5">
                  <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700">
                    Posts:{" "}
                    {plan.postLimit === null || plan.postLimit === undefined
                      ? "Unlimited"
                      : `${plan.postLimit}/mo`}
                  </span>
                  <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-700">
                    Rank Priority: #{plan.rankPriority ?? 4}
                  </span>
                  {plan.frontPageEligible && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 border border-amber-200 px-2 py-1 text-[11px] font-medium text-amber-800">
                      <Sparkles className="w-3 h-3" /> Front Page
                    </span>
                  )}
                  {plan.allowVideo && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 border border-blue-200 px-2 py-1 text-[11px] font-medium text-blue-700">
                      <Video className="w-3 h-3" /> Video
                    </span>
                  )}
                </div>

                <ul className="mt-4 space-y-1.5 text-xs text-gray-600">
                  {(Array.isArray(plan.features) ? plan.features : []).map(
                    (feat, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>

              <div className="mt-5 pt-4 border-t border-gray-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => openEditModal(plan)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 px-3 py-1.5 text-xs font-semibold text-gray-700 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit Pricing & Perks
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleToggleActive(plan)}
                    className="rounded-lg border border-gray-200 hover:bg-gray-50 px-2.5 py-1.5 text-xs font-medium text-gray-600 cursor-pointer"
                  >
                    {plan.isActive === false ? "Activate" : "Hide"}
                  </button>
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleDelete(plan)}
                    className="rounded-lg border border-red-200 bg-red-50/50 hover:bg-red-50 p-1.5 text-red-600 cursor-pointer"
                    title="Delete or archive plan"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create / Edit Modal */}
      {editingPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  {editingPlan.id
                    ? `Edit ${editingPlan.name} Plan`
                    : "Create Subscription Plan"}
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Changes apply immediately to new purchases and active tier entitlements.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingPlan(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Tier Name
                  </label>
                  <Input
                    type="text"
                    required
                    placeholder="e.g. GOLD, DIAMOND"
                    value={editingPlan.name}
                    onChange={(e) =>
                      setEditingPlan({ ...editingPlan, name: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Billing Duration (Months)
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={60}
                    required
                    value={editingPlan.duration}
                    onChange={(e) =>
                      setEditingPlan({
                        ...editingPlan,
                        duration: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Display Order
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={editingPlan.order}
                    onChange={(e) =>
                      setEditingPlan({ ...editingPlan, order: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Base Price (NGN)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    step="any"
                    required
                    value={editingPlan.price}
                    onChange={(e) =>
                      setEditingPlan({ ...editingPlan, price: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Discount (%)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    value={editingPlan.discountPercentage}
                    onChange={(e) =>
                      setEditingPlan({
                        ...editingPlan,
                        discountPercentage: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Search Rank Priority (1 = Highest)
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={10}
                    value={editingPlan.rankPriority}
                    onChange={(e) =>
                      setEditingPlan({
                        ...editingPlan,
                        rankPriority: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingPlan.unlimitedPosts}
                      onChange={(e) =>
                        setEditingPlan({
                          ...editingPlan,
                          unlimitedPosts: e.target.checked,
                        })
                      }
                      className="rounded border-gray-300"
                    />
                    Unlimited Monthly Property & Product Uploads
                  </label>

                  {!editingPlan.unlimitedPosts && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-600">Max posts:</span>
                      <Input
                        type="number"
                        min={0}
                        value={editingPlan.postLimit}
                        onChange={(e) =>
                          setEditingPlan({
                            ...editingPlan,
                            postLimit: e.target.value,
                          })
                        }
                        className="w-24 rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-sm"
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-gray-200">
                  <label className="inline-flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingPlan.frontPageEligible}
                      onChange={(e) =>
                        setEditingPlan({
                          ...editingPlan,
                          frontPageEligible: e.target.checked,
                        })
                      }
                      className="rounded border-gray-300"
                    />
                    Automatic Front-Page Display
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingPlan.allowVideo}
                      onChange={(e) =>
                        setEditingPlan({
                          ...editingPlan,
                          allowVideo: e.target.checked,
                        })
                      }
                      className="rounded border-gray-300"
                    />
                    Allow Video Uploads
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingPlan.isPopular}
                      onChange={(e) =>
                        setEditingPlan({
                          ...editingPlan,
                          isPopular: e.target.checked,
                        })
                      }
                      className="rounded border-gray-300"
                    />
                    Show &ldquo;Recommended&rdquo; Badge
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingPlan.isActive}
                      onChange={(e) =>
                        setEditingPlan({
                          ...editingPlan,
                          isActive: e.target.checked,
                        })
                      }
                      className="rounded border-gray-300"
                    />
                    Active (Visible on Pricing Page)
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Short Description (Optional)
                </label>
                <Input
                  type="text"
                  placeholder="Optional subtitle for this tier"
                  value={editingPlan.description}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      description: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Features Bullet List (one feature per line)
                </label>
                <textarea
                  rows={4}
                  required
                  value={editingPlan.featuresText}
                  onChange={(e) =>
                    setEditingPlan({
                      ...editingPlan,
                      featuresText: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-100">
                <CustomButton
                  type="button"
                  variant="tertiary"
                  className="w-auto px-4"
                  onClick={() => setEditingPlan(null)}
                >
                  Cancel
                </CustomButton>
                <CustomButton
                  type="submit"
                  variant="primary"
                  disabled={isPending}
                  className="w-auto px-5"
                >
                  {isPending
                    ? "Saving..."
                    : editingPlan.id
                      ? "Save Changes"
                      : "Create Plan"}
                </CustomButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
