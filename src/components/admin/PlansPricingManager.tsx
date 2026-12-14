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
import { Plus, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import PriceInput from "@/components/inputs/PriceInput";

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
      <div className="rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setSelectedDuration("all")}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer",
                selectedDuration === "all"
                  ? "bg-primary text-white shadow-2xs"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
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
                  "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer",
                  selectedDuration === String(d)
                    ? "bg-primary text-white shadow-2xs"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                )}
              >
                {d === 1 ? "1 Month" : `${d} Months`}
              </button>
            ))}
          </div>

          <CustomButton
            type="button"
            variant="primary"
            className="w-auto px-4 py-1.5 h-9 text-xs sm:text-sm self-start sm:self-auto"
            onClick={openCreateModal}
          >
            <span className="inline-flex items-center gap-1.5">
              <Plus className="w-4 h-4" />
              New Plan
            </span>
          </CustomButton>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50/80 text-[11px] font-medium uppercase tracking-wider text-gray-500">
                <th className="py-3 px-4">Plan Tier</th>
                <th className="py-3 px-4">Cycle</th>
                <th className="py-3 px-4 text-right">Price</th>
                <th className="py-3 px-4">Post Limit</th>
                <th className="py-3 px-4">Perks</th>
                <th className="py-3 px-4 text-right">Active Users</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {filteredPlans.map((plan) => {
                const discount = Number(plan.discountPercentage || 0);
                const effectivePrice =
                  discount > 0
                    ? Math.round(plan.price * (1 - discount / 100) * 100) / 100
                    : plan.price;

                const perks: string[] = [`Rank #${plan.rankPriority ?? 4}`];
                if (plan.frontPageEligible) perks.push("Front-page");
                if (plan.allowVideo) perks.push("Video");

                return (
                  <tr
                    key={plan.id}
                    className={cn(
                      "hover:bg-gray-50/60",
                      plan.isActive === false && "opacity-65"
                    )}
                  >
                    <td className="py-3.5 px-4 max-w-[220px]">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-gray-900">
                          {plan.name}
                        </span>
                        {plan.isPopular && (
                          <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                            Recommended
                          </span>
                        )}
                      </div>
                      {plan.description && (
                        <p className="text-xs text-gray-500 truncate mt-0.5">
                          {plan.description}
                        </p>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-xs text-gray-600 whitespace-nowrap tabular-nums">
                      {plan.duration === 1
                        ? "1 month"
                        : `${plan.duration} months`}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap tabular-nums">
                      <span className="font-semibold text-gray-900">
                        {formatPrice(effectivePrice, plan.currency || "NGN")}
                      </span>
                      {discount > 0 && (
                        <p className="text-[11px] text-gray-400">
                          <span className="line-through">
                            {formatPrice(plan.price, plan.currency || "NGN")}
                          </span>{" "}
                          <span className="text-emerald-700 font-medium">
                            (-{discount}%)
                          </span>
                        </p>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-xs text-gray-700 whitespace-nowrap tabular-nums">
                      {plan.postLimit === null || plan.postLimit === undefined
                        ? "Unlimited"
                        : `${plan.postLimit} per mo`}
                    </td>

                    <td className="py-3.5 px-4 text-xs text-gray-600 whitespace-nowrap">
                      {perks.join(" · ")}
                    </td>

                    <td className="py-3.5 px-4 text-right text-xs font-medium text-gray-900 tabular-nums whitespace-nowrap">
                      {plan.activeSubscribers ?? 0}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-700">
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            plan.isActive === false
                              ? "bg-gray-400"
                              : "bg-emerald-500"
                          )}
                        />
                        {plan.isActive === false ? "Hidden" : "Active"}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => openEditModal(plan)}
                          className="rounded-lg border border-gray-200 bg-white hover:bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-700 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleToggleActive(plan)}
                          className="rounded-lg border border-gray-200 bg-white hover:bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-600 cursor-pointer"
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
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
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
                  <PriceInput
                    required
                    placeholder="e.g. ₦15,000"
                    value={editingPlan.price}
                    onValueChange={(val) =>
                      setEditingPlan({ ...editingPlan, price: val })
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
