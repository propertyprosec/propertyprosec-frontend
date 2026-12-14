"use client";

import React, { useMemo, useState, useTransition } from "react";
import {
  IAdminCategoryItem,
  IAdminSubcategoryItem,
  IPropertyCatalogSettings,
} from "@/interface/admin";
import {
  createCategoryAction,
  createSubcategoryAction,
  deleteCategoryAction,
  deleteSubcategoryAction,
  updateCategoryAction,
  updatePlatformSettingsAction,
  updateSubcategoryAction,
} from "@/actions/admin-flexibility";
import { showToaster } from "@/lib/general";
import { formatPrice } from "@/lib/payment";
import CustomButton from "../buttons/CustomButton";
import TopHeading from "../misc/TopHeading";
import { Edit3, Plus, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { SelectField } from "@/components/ui/select-field";
import { Input } from "@/components/ui/input";

interface Props {
  categories: IAdminCategoryItem[];
  propertyCatalog: IPropertyCatalogSettings;
}

export default function CategoriesCatalogManager({
  categories,
  propertyCatalog,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<
    "property" | "product" | "attributes"
  >("property");

  // Category modal state
  const [categoryModal, setCategoryModal] = useState<{
    id?: string;
    name: string;
    type: "property" | "product";
    description: string;
    status: "active" | "inactive";
    sortOrder: string;
    affiliateCommissionPct: string;
    escrowPlatformFeePct: string;
    inspectionFee: string;
  } | null>(null);

  // Subcategory modal state
  const [subModal, setSubModal] = useState<{
    id?: string;
    categoryId: string;
    categoryName: string;
    name: string;
    description: string;
    status: "active" | "inactive";
    sortOrder: string;
  } | null>(null);

  // Property catalog state
  const [catalogState, setCatalogState] =
    useState<IPropertyCatalogSettings>(propertyCatalog);
  const [newPropType, setNewPropType] = useState("");
  const [newPropTypeClass, setNewPropTypeClass] = useState<
    "residential" | "commercial" | "land"
  >("residential");
  const [newPropAmenity, setNewPropAmenity] = useState("");
  const [newLandAmenity, setNewLandAmenity] = useState("");
  const [newDocLabel, setNewDocLabel] = useState("");
  const [newDocValue, setNewDocValue] = useState("");

  const filteredCategories = useMemo(
    () =>
      activeTab === "attributes"
        ? []
        : categories.filter((c) => c.type === activeTab),
    [categories, activeTab]
  );

  const openCreateCategory = (type: "property" | "product") => {
    setCategoryModal({
      name: "",
      type,
      description: "",
      status: "active",
      sortOrder: "0",
      affiliateCommissionPct: "",
      escrowPlatformFeePct: "",
      inspectionFee: "",
    });
  };

  const openEditCategory = (cat: IAdminCategoryItem) => {
    setCategoryModal({
      id: cat.id,
      name: cat.name,
      type: cat.type,
      description: cat.description || "",
      status: cat.status,
      sortOrder: String(cat.sortOrder ?? 0),
      affiliateCommissionPct:
        cat.affiliateCommissionRate !== null &&
        cat.affiliateCommissionRate !== undefined
          ? String(Math.round(cat.affiliateCommissionRate * 10000) / 100)
          : "",
      escrowPlatformFeePct:
        cat.escrowPlatformFeeRate !== null &&
        cat.escrowPlatformFeeRate !== undefined
          ? String(Math.round(cat.escrowPlatformFeeRate * 10000) / 100)
          : "",
      inspectionFee:
        cat.inspectionFee !== null && cat.inspectionFee !== undefined
          ? String(cat.inspectionFee)
          : "",
    });
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryModal || !categoryModal.name.trim()) return;

    const payload = {
      name: categoryModal.name.trim(),
      type: categoryModal.type,
      description: categoryModal.description.trim() || null,
      status: categoryModal.status,
      sortOrder: Number(categoryModal.sortOrder) || 0,
      affiliateCommissionRate:
        categoryModal.affiliateCommissionPct.trim() !== ""
          ? Number(categoryModal.affiliateCommissionPct) / 100
          : null,
      escrowPlatformFeeRate:
        categoryModal.escrowPlatformFeePct.trim() !== ""
          ? Number(categoryModal.escrowPlatformFeePct) / 100
          : null,
      inspectionFee:
        categoryModal.inspectionFee.trim() !== ""
          ? Number(categoryModal.inspectionFee)
          : null,
    };

    startTransition(async () => {
      const res: any = categoryModal.id
        ? await updateCategoryAction(categoryModal.id, payload)
        : await createCategoryAction(payload);

      if (res?.success === false || res?.requestFail) {
        showToaster(res?.message || "Failed to save category", "destructive");
        return;
      }
      showToaster(
        categoryModal.id ? "Category updated" : "Category created",
        "success"
      );
      setCategoryModal(null);
      router.refresh();
    });
  };

  const handleDeleteCategory = (cat: IAdminCategoryItem) => {
    if (
      !window.confirm(
        `Delete or deactivate "${cat.name}"? Categories with existing listings are safely marked inactive instead of hard-deleted.`
      )
    ) {
      return;
    }

    startTransition(async () => {
      const res: any = await deleteCategoryAction(cat.id);
      if (res?.success === false || res?.requestFail) {
        showToaster(res?.message || "Failed to remove category", "destructive");
        return;
      }
      showToaster(res?.message || "Category removed", "success");
      router.refresh();
    });
  };

  const openCreateSubcategory = (cat: IAdminCategoryItem) => {
    setSubModal({
      categoryId: cat.id,
      categoryName: cat.name,
      name: "",
      description: "",
      status: "active",
      sortOrder: "0",
    });
  };

  const openEditSubcategory = (
    cat: IAdminCategoryItem,
    sub: IAdminSubcategoryItem
  ) => {
    setSubModal({
      id: sub.id,
      categoryId: cat.id,
      categoryName: cat.name,
      name: sub.name,
      description: sub.description || "",
      status: sub.status,
      sortOrder: String(sub.sortOrder ?? 0),
    });
  };

  const handleSaveSubcategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subModal || !subModal.name.trim()) return;

    const payload = {
      categoryId: subModal.categoryId,
      name: subModal.name.trim(),
      description: subModal.description.trim() || null,
      status: subModal.status,
      sortOrder: Number(subModal.sortOrder) || 0,
    };

    startTransition(async () => {
      const res: any = subModal.id
        ? await updateSubcategoryAction(subModal.id, payload)
        : await createSubcategoryAction(payload);

      if (res?.success === false || res?.requestFail) {
        showToaster(res?.message || "Failed to save subcategory", "destructive");
        return;
      }
      showToaster(
        subModal.id ? "Subcategory updated" : "Subcategory added",
        "success"
      );
      setSubModal(null);
      router.refresh();
    });
  };

  const handleDeleteSubcategory = (sub: IAdminSubcategoryItem) => {
    if (!window.confirm(`Remove subcategory "${sub.name}"?`)) return;
    startTransition(async () => {
      const res: any = await deleteSubcategoryAction(sub.id);
      if (res?.success === false || res?.requestFail) {
        showToaster(res?.message || "Failed to delete subcategory", "destructive");
        return;
      }
      showToaster(res?.message || "Subcategory removed", "success");
      router.refresh();
    });
  };

  // Property Catalog helpers
  const addPropertyType = () => {
    const val = newPropType.trim();
    if (!val) return;
    if (
      catalogState.propertyTypes.some(
        (t) => t.toLowerCase() === val.toLowerCase()
      )
    ) {
      showToaster("Property type already exists", "destructive");
      return;
    }
    const nextTypes = [...catalogState.propertyTypes, val];
    const nextLand =
      newPropTypeClass === "land"
        ? [...catalogState.landPropertyTypes, val]
        : catalogState.landPropertyTypes;
    const nextComm =
      newPropTypeClass === "commercial"
        ? [...catalogState.commercialPropertyTypes, val]
        : catalogState.commercialPropertyTypes;
    setCatalogState({
      ...catalogState,
      propertyTypes: nextTypes,
      landPropertyTypes: nextLand,
      commercialPropertyTypes: nextComm,
    });
    setNewPropType("");
  };

  const removePropertyType = (val: string) => {
    setCatalogState({
      ...catalogState,
      propertyTypes: catalogState.propertyTypes.filter((t) => t !== val),
      landPropertyTypes: catalogState.landPropertyTypes.filter((t) => t !== val),
      commercialPropertyTypes: catalogState.commercialPropertyTypes.filter(
        (t) => t !== val
      ),
    });
  };

  const handleSavePropertyCatalog = () => {
    startTransition(async () => {
      const res: any = await updatePlatformSettingsAction(
        "property_catalog",
        catalogState
      );
      if (res?.success === false || res?.requestFail) {
        showToaster(
          res?.message || "Failed to save property catalog options",
          "destructive"
        );
        return;
      }
      showToaster("Property catalog options saved!", "success");
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <TopHeading title="Categories & Catalog" />
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Organize property and marketplace categories, fee overrides, property types, amenities, and title documents.
          </p>
        </div>

        {activeTab !== "attributes" && (
          <CustomButton
            type="button"
            variant="primary"
            className="w-auto px-4 self-start sm:self-auto"
            onClick={() => openCreateCategory(activeTab)}
          >
            <span className="inline-flex items-center gap-1.5">
              <Plus className="w-4 h-4" />
              New {activeTab === "property" ? "Property" : "Product"} Category
            </span>
          </CustomButton>
        )}
      </div>

      {activeTab !== "attributes" ? (
        <div className="rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveTab("property")}
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors bg-primary text-white shadow-2xs"
              >
                Property Categories (
                {categories.filter((c) => c.type === "property").length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("product")}
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              >
                Product Categories (
                {categories.filter((c) => c.type === "product").length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("attributes")}
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              >
                Catalog Attributes
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/80 text-[11px] font-medium uppercase tracking-wider text-gray-500">
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Subcategories</th>
                  <th className="py-3 px-4">Fee Overrides</th>
                  <th className="py-3 px-4 text-right">Listings</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filteredCategories.map((cat) => {
                  const overrides: string[] = [];
                  if (
                    cat.inspectionFee !== null &&
                    cat.inspectionFee !== undefined
                  ) {
                    overrides.push(
                      `Inspection ${formatPrice(cat.inspectionFee)}`
                    );
                  }
                  if (
                    cat.affiliateCommissionRate !== null &&
                    cat.affiliateCommissionRate !== undefined
                  ) {
                    overrides.push(
                      `Affiliate ${(cat.affiliateCommissionRate * 100).toFixed(1)}%`
                    );
                  }
                  if (
                    cat.escrowPlatformFeeRate !== null &&
                    cat.escrowPlatformFeeRate !== undefined
                  ) {
                    overrides.push(
                      `Platform ${(cat.escrowPlatformFeeRate * 100).toFixed(1)}%`
                    );
                  }

                  return (
                    <tr
                      key={cat.id}
                      className={cn(
                        "hover:bg-gray-50/60 align-top",
                        cat.status === "inactive" && "opacity-65"
                      )}
                    >
                      <td className="py-3.5 px-4 max-w-[220px]">
                        <p className="font-medium text-gray-900">{cat.name}</p>
                        {cat.description && (
                          <p className="text-xs text-gray-500 line-clamp-2 mt-0.5">
                            {cat.description}
                          </p>
                        )}
                        <p className="text-[11px] text-gray-400 mt-0.5 tabular-nums">
                          Order {cat.sortOrder ?? 0}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 max-w-[340px]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(cat.subcategories || []).map((sub) => (
                            <span
                              key={sub.id}
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs",
                                sub.status === "inactive"
                                  ? "border-dashed border-gray-300 bg-gray-50 text-gray-400"
                                  : "border-gray-200 bg-gray-50 text-gray-800"
                              )}
                            >
                              <span>{sub.name}</span>
                              {typeof sub.listingCount === "number" && (
                                <span className="text-[10px] text-gray-400 tabular-nums">
                                  ({sub.listingCount})
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => openEditSubcategory(cat, sub)}
                                className="text-gray-400 hover:text-primary cursor-pointer"
                                title="Edit subcategory"
                              >
                                <Edit3 className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteSubcategory(sub)}
                                className="text-gray-400 hover:text-red-600 cursor-pointer"
                                title="Delete subcategory"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                          <button
                            type="button"
                            onClick={() => openCreateSubcategory(cat)}
                            className="inline-flex items-center gap-0.5 rounded-md border border-dashed border-gray-300 px-2 py-0.5 text-xs font-medium text-gray-600 hover:border-primary hover:text-primary cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            Add
                          </button>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-xs text-gray-600">
                        {overrides.length > 0 ? (
                          <div className="space-y-0.5 tabular-nums">
                            {overrides.map((ov) => (
                              <p key={ov}>{ov}</p>
                            ))}
                          </div>
                        ) : (
                          <span className="text-gray-400">Default</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right font-medium text-gray-900 tabular-nums whitespace-nowrap">
                        {cat.totalListings}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-700 capitalize">
                          <span
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              cat.status === "active"
                                ? "bg-emerald-500"
                                : "bg-gray-400"
                            )}
                          />
                          {cat.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditCategory(cat)}
                            className="rounded-lg border border-gray-200 bg-white hover:bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-700 cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => handleDeleteCategory(cat)}
                            className="rounded-lg border border-red-200 bg-red-50/50 hover:bg-red-50 p-1.5 text-red-600 cursor-pointer"
                            title="Delete category"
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
      ) : (
        /* Tab 3: Catalog Attributes Split-Section Sheet */
        <div className="rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50 flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setActiveTab("property")}
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors text-gray-600 hover:text-gray-900 hover:bg-gray-100"
            >
              Property Categories (
              {categories.filter((c) => c.type === "property").length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("product")}
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors text-gray-600 hover:text-gray-900 hover:bg-gray-100"
            >
              Product Categories (
              {categories.filter((c) => c.type === "product").length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("attributes")}
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors bg-primary text-white shadow-2xs"
            >
              Catalog Attributes
            </button>
          </div>

          <div className="divide-y divide-gray-100">
            {/* Section 1: Property Types */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6">
              <div className="md:col-span-4 space-y-1">
                <h3 className="text-sm font-semibold text-gray-900">
                  Property Types ({catalogState.propertyTypes.length})
                </h3>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Classification controls which upload fields appear (for example, Land hides bedrooms and requests plot size).
                </p>
              </div>
              <div className="md:col-span-8 space-y-4">
                <div className="flex flex-wrap gap-2">
                  {catalogState.propertyTypes.map((type) => {
                    const isLand =
                      catalogState.landPropertyTypes.includes(type);
                    const isComm =
                      catalogState.commercialPropertyTypes.includes(type);
                    return (
                      <span
                        key={type}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-800"
                      >
                        <span>{type}</span>
                        <span
                          className={cn(
                            "rounded px-1.5 py-0.2 text-[10px]",
                            isLand
                              ? "bg-amber-100 text-amber-800"
                              : isComm
                                ? "bg-blue-100 text-blue-800"
                                : "bg-emerald-100 text-emerald-800"
                          )}
                        >
                          {isLand
                            ? "Land"
                            : isComm
                              ? "Commercial"
                              : "Residential"}
                        </span>
                        <button
                          type="button"
                          onClick={() => removePropertyType(type)}
                          className="text-gray-400 hover:text-red-600 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    type="text"
                    placeholder="New property type (e.g. Duplex, Studio)"
                    value={newPropType}
                    onChange={(e) => setNewPropType(e.target.value)}
                    className="h-9 rounded-lg border border-gray-300 px-3 text-sm flex-1 min-w-[200px]"
                  />
                  <SelectField
                    value={newPropTypeClass}
                    onChange={(e) => setNewPropTypeClass(e.target.value as any)}
                    className="h-9 rounded-lg border border-gray-300 px-3 text-sm bg-white w-auto"
                  >
                    <option value="residential">Residential</option>
                    <option value="commercial">Commercial</option>
                    <option value="land">Land</option>
                  </SelectField>
                  <CustomButton
                    type="button"
                    variant="outline"
                    className="w-auto px-3.5 h-9 text-xs"
                    onClick={addPropertyType}
                  >
                    + Add Type
                  </CustomButton>
                </div>
              </div>
            </div>

            {/* Section 2: Building Amenities */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6">
              <div className="md:col-span-4 space-y-1">
                <h3 className="text-sm font-semibold text-gray-900">
                  Building Amenities ({catalogState.propertyAmenities.length})
                </h3>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Selectable features for residential and commercial property listings.
                </p>
              </div>
              <div className="md:col-span-8 space-y-4">
                <div className="flex flex-wrap gap-2">
                  {catalogState.propertyAmenities.map((am) => (
                    <span
                      key={am}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs text-gray-700"
                    >
                      {am}
                      <button
                        type="button"
                        onClick={() =>
                          setCatalogState({
                            ...catalogState,
                            propertyAmenities:
                              catalogState.propertyAmenities.filter(
                                (x) => x !== am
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
                <div className="flex gap-2 max-w-md">
                  <Input
                    type="text"
                    placeholder="Add building amenity (e.g. Solar Inverter)"
                    value={newPropAmenity}
                    onChange={(e) => setNewPropAmenity(e.target.value)}
                    className="h-9 rounded-lg border border-gray-300 px-3 text-sm flex-1"
                  />
                  <CustomButton
                    type="button"
                    variant="outline"
                    className="w-auto px-3.5 h-9 text-xs"
                    onClick={() => {
                      if (!newPropAmenity.trim()) return;
                      setCatalogState({
                        ...catalogState,
                        propertyAmenities: [
                          ...catalogState.propertyAmenities,
                          newPropAmenity.trim(),
                        ],
                      });
                      setNewPropAmenity("");
                    }}
                  >
                    Add
                  </CustomButton>
                </div>
              </div>
            </div>

            {/* Section 3: Land Amenities */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6">
              <div className="md:col-span-4 space-y-1">
                <h3 className="text-sm font-semibold text-gray-900">
                  Land Features ({catalogState.landAmenities.length})
                </h3>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Attributes shown when listing land or serviced plots.
                </p>
              </div>
              <div className="md:col-span-8 space-y-4">
                <div className="flex flex-wrap gap-2">
                  {catalogState.landAmenities.map((am) => (
                    <span
                      key={am}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs text-gray-700"
                    >
                      {am}
                      <button
                        type="button"
                        onClick={() =>
                          setCatalogState({
                            ...catalogState,
                            landAmenities: catalogState.landAmenities.filter(
                              (x) => x !== am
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
                <div className="flex gap-2 max-w-md">
                  <Input
                    type="text"
                    placeholder="Add land feature (e.g. Survey Beacons)"
                    value={newLandAmenity}
                    onChange={(e) => setNewLandAmenity(e.target.value)}
                    className="h-9 rounded-lg border border-gray-300 px-3 text-sm flex-1"
                  />
                  <CustomButton
                    type="button"
                    variant="outline"
                    className="w-auto px-3.5 h-9 text-xs"
                    onClick={() => {
                      if (!newLandAmenity.trim()) return;
                      setCatalogState({
                        ...catalogState,
                        landAmenities: [
                          ...catalogState.landAmenities,
                          newLandAmenity.trim(),
                        ],
                      });
                      setNewLandAmenity("");
                    }}
                  >
                    Add
                  </CustomButton>
                </div>
              </div>
            </div>

            {/* Section 4: Title Documents */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6">
              <div className="md:col-span-4 space-y-1">
                <h3 className="text-sm font-semibold text-gray-900">
                  Title Documents ({catalogState.titleDocuments.length})
                </h3>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Accepted ownership document options for property listings.
                </p>
              </div>
              <div className="md:col-span-8 space-y-4">
                <div className="flex flex-wrap gap-2">
                  {catalogState.titleDocuments.map((doc) => (
                    <span
                      key={doc.value}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1 text-xs text-gray-800"
                    >
                      <span className="font-medium">{doc.label}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setCatalogState({
                            ...catalogState,
                            titleDocuments: catalogState.titleDocuments.filter(
                              (d) => d.value !== doc.value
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
                <div className="flex flex-wrap gap-2">
                  <Input
                    type="text"
                    placeholder="Display label (e.g. Allocation Letter)"
                    value={newDocLabel}
                    onChange={(e) => setNewDocLabel(e.target.value)}
                    className="h-9 rounded-lg border border-gray-300 px-3 text-sm flex-1 min-w-[180px]"
                  />
                  <Input
                    type="text"
                    placeholder="Short value (optional)"
                    value={newDocValue}
                    onChange={(e) => setNewDocValue(e.target.value)}
                    className="h-9 rounded-lg border border-gray-300 px-3 text-sm w-44"
                  />
                  <CustomButton
                    type="button"
                    variant="outline"
                    className="w-auto px-3.5 h-9 text-xs"
                    onClick={() => {
                      const lbl = newDocLabel.trim();
                      if (!lbl) return;
                      const val = newDocValue.trim() || lbl;
                      setCatalogState({
                        ...catalogState,
                        titleDocuments: [
                          ...catalogState.titleDocuments,
                          { label: lbl, value: val },
                        ],
                      });
                      setNewDocLabel("");
                      setNewDocValue("");
                    }}
                  >
                    + Add Document
                  </CustomButton>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-gray-50/70 border-t border-gray-200 px-6 py-4 flex justify-end">
            <CustomButton
              type="button"
              variant="primary"
              disabled={isPending}
              className="w-auto px-6"
              onClick={handleSavePropertyCatalog}
            >
              {isPending ? "Saving Catalog..." : "Save Catalog Options"}
            </CustomButton>
          </div>
        </div>
      )}

      {/* Category Modal */}
      {categoryModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="text-base font-bold text-gray-900">
                {categoryModal.id ? "Edit Category" : "Create Category"}
              </h3>
              <button
                type="button"
                onClick={() => setCategoryModal(null)}
                className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Category Name
                  </label>
                  <Input
                    type="text"
                    required
                    value={categoryModal.name}
                    onChange={(e) =>
                      setCategoryModal({
                        ...categoryModal,
                        name: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Domain Type
                  </label>
                  <SelectField
                    value={categoryModal.type}
                    onChange={(e) =>
                      setCategoryModal({
                        ...categoryModal,
                        type: e.target.value as "property" | "product",
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="property">Property</option>
                    <option value="product">Marketplace Product</option>
                  </SelectField>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Status
                  </label>
                  <SelectField
                    value={categoryModal.status}
                    onChange={(e) =>
                      setCategoryModal({
                        ...categoryModal,
                        status: e.target.value as "active" | "inactive",
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </SelectField>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Sort Order
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={categoryModal.sortOrder}
                    onChange={(e) =>
                      setCategoryModal({
                        ...categoryModal,
                        sortOrder: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Description (Optional)
                </label>
                <Input
                  type="text"
                  value={categoryModal.description}
                  onChange={(e) =>
                    setCategoryModal({
                      ...categoryModal,
                      description: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="rounded-xl border border-gray-200 bg-gray-50 p-3.5 space-y-3">
                <p className="text-xs font-semibold text-gray-800">
                  Optional Per-Category Pricing Overrides (leave blank to inherit global rates)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] text-gray-600 mb-1">
                      Affiliate Rate (%)
                    </label>
                    <Input
                      type="number"
                      min={0}
                      max={50}
                      step="0.1"
                      placeholder="Default"
                      value={categoryModal.affiliateCommissionPct}
                      onChange={(e) =>
                        setCategoryModal({
                          ...categoryModal,
                          affiliateCommissionPct: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-gray-600 mb-1">
                      Platform Escrow (%)
                    </label>
                    <Input
                      type="number"
                      min={0}
                      max={50}
                      step="0.1"
                      placeholder="Default"
                      value={categoryModal.escrowPlatformFeePct}
                      onChange={(e) =>
                        setCategoryModal({
                          ...categoryModal,
                          escrowPlatformFeePct: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-sm"
                    />
                  </div>
                  {categoryModal.type === "property" && (
                    <div>
                      <label className="block text-[11px] text-gray-600 mb-1">
                        Inspection Fee (₦)
                      </label>
                      <Input
                        type="number"
                        min={0}
                        step="100"
                        placeholder="Default"
                        value={categoryModal.inspectionFee}
                        onChange={(e) =>
                          setCategoryModal({
                            ...categoryModal,
                            inspectionFee: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-sm"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <CustomButton
                  type="button"
                  variant="tertiary"
                  className="w-auto px-4"
                  onClick={() => setCategoryModal(null)}
                >
                  Cancel
                </CustomButton>
                <CustomButton
                  type="submit"
                  variant="primary"
                  disabled={isPending}
                  className="w-auto px-5"
                >
                  {isPending ? "Saving..." : "Save Category"}
                </CustomButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Subcategory Modal */}
      {subModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-gray-900">
                  {subModal.id ? "Edit Subcategory" : "Add Subcategory"}
                </h3>
                <p className="text-xs text-gray-500">
                  Parent category: {subModal.categoryName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubModal(null)}
                className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSubcategory} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Subcategory Name
                </label>
                <Input
                  type="text"
                  required
                  value={subModal.name}
                  onChange={(e) =>
                    setSubModal({ ...subModal, name: e.target.value })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Status
                  </label>
                  <SelectField
                    value={subModal.status}
                    onChange={(e) =>
                      setSubModal({
                        ...subModal,
                        status: e.target.value as "active" | "inactive",
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </SelectField>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Sort Order
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={subModal.sortOrder}
                    onChange={(e) =>
                      setSubModal({ ...subModal, sortOrder: e.target.value })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <CustomButton
                  type="button"
                  variant="tertiary"
                  className="w-auto px-4"
                  onClick={() => setSubModal(null)}
                >
                  Cancel
                </CustomButton>
                <CustomButton
                  type="submit"
                  variant="primary"
                  disabled={isPending}
                  className="w-auto px-4"
                >
                  {isPending ? "Saving..." : "Save Subcategory"}
                </CustomButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
