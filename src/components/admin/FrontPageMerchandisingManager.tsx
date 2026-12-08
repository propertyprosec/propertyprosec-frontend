"use client";

import React, { useMemo, useState, useTransition } from "react";
import { IProperty } from "@/interface/property";
import { IProduct } from "@/interface/product";
import {
  updateProductMerchandisingAction,
  updatePropertyMerchandisingAction,
} from "@/actions/admin-flexibility";
import { formatPrice } from "@/lib/payment";
import { showToaster } from "@/lib/general";
import TopHeading from "../misc/TopHeading";
import EmptyState from "../misc/Empty";
import { EyeOff, Pin, RotateCcw, Search, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";

interface Props {
  properties: IProperty[];
  products: IProduct[];
}

export default function FrontPageMerchandisingManager({
  properties,
  products,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<"properties" | "products">(
    "properties"
  );
  const [search, setSearch] = useState("");
  const [feeInputs, setFeeInputs] = useState<Record<string, string>>({});

  const filteredProperties = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return properties;
    return properties.filter(
      (p) =>
        p.title?.toLowerCase().includes(q) ||
        p.address?.toLowerCase().includes(q) ||
        p.user?.fullName?.toLowerCase().includes(q)
    );
  }, [properties, search]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.title?.toLowerCase().includes(q) ||
        p.brand?.toLowerCase().includes(q) ||
        p.user?.fullName?.toLowerCase().includes(q)
    );
  }, [products, search]);

  const activeFrontPageCount =
    properties.filter((p) => p.isFrontPage).length +
    products.filter((p) => p.isFrontPage).length;

  const handlePropertyOverride = (
    propertyId: string,
    featuredOverride: "pinned" | "excluded" | null,
    inspectionFee?: number | null
  ) => {
    startTransition(async () => {
      const res: any = await updatePropertyMerchandisingAction(propertyId, {
        featuredOverride,
        ...(inspectionFee !== undefined ? { inspectionFee } : {}),
      });
      if (res?.success === false || res?.requestFail) {
        showToaster(
          res?.message || "Failed to update property merchandising",
          "destructive"
        );
        return;
      }
      showToaster("Property merchandising updated", "success");
      router.refresh();
    });
  };

  const handleProductOverride = (
    productId: string,
    featuredOverride: "pinned" | "excluded" | null
  ) => {
    startTransition(async () => {
      const res: any = await updateProductMerchandisingAction(productId, {
        featuredOverride,
      });
      if (res?.success === false || res?.requestFail) {
        showToaster(
          res?.message || "Failed to update product merchandising",
          "destructive"
        );
        return;
      }
      showToaster("Product merchandising updated", "success");
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-2xs space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <TopHeading title="Front-Page Merchandising & Overrides" />
            <p className="mt-1 text-xs sm:text-sm text-gray-500">
              Listings from front-page eligible subscription plans appear automatically. Use editorial controls below to pin any published listing to the front page, exclude a listing, or set a custom per-property inspection fee.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3.5 py-1.5 text-xs font-semibold text-amber-800">
            <Sparkles className="w-3.5 h-3.5" />
            {activeFrontPageCount} Active Front-Page Listing(s)
          </span>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setActiveTab("properties")}
            className={cn(
              "px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer transition-colors",
              activeTab === "properties"
                ? "bg-primary text-white"
                : "text-gray-600 hover:text-gray-900"
            )}
          >
            Properties ({properties.filter((p) => p.isFrontPage).length} on Front Page / {properties.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("products")}
            className={cn(
              "px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer transition-colors",
              activeTab === "products"
                ? "bg-primary text-white"
                : "text-gray-600 hover:text-gray-900"
            )}
          >
            Products ({products.filter((p) => p.isFrontPage).length} on Front Page / {products.length})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            type="text"
            placeholder="Search published listings..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-gray-200 bg-white pl-9 pr-3 py-2 text-sm"
          />
        </div>
      </div>

      {activeTab === "properties" ? (
        filteredProperties.length === 0 ? (
          <EmptyState
            title="No published properties found"
            message="Approve pending properties first to feature them on the front page."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredProperties.map((prop) => {
              const override = prop.featuredOverride || null;
              const feeVal =
                feeInputs[prop.id] !== undefined
                  ? feeInputs[prop.id]
                  : prop.inspectionFee
                    ? String(prop.inspectionFee)
                    : "";

              return (
                <div
                  key={prop.id}
                  className={cn(
                    "rounded-2xl border bg-white p-5 shadow-2xs flex flex-col justify-between gap-4",
                    prop.isFrontPage
                      ? "border-amber-300 bg-amber-50/10"
                      : "border-gray-200"
                  )}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-gray-900">
                          {prop.title}
                        </h3>
                        <p className="text-xs text-gray-500">
                          {prop.address} • {formatPrice(prop.price, prop.currency || "NGN")}
                        </p>
                        <p className="text-[11px] text-gray-400 mt-0.5">
                          Owner: {prop.user?.fullName || prop.user?.email || "N/A"} (
                          {prop.user?.subscription?.plan?.name || "FREE"})
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        {prop.isFrontPage ? (
                          <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                            Showing on Front Page
                          </span>
                        ) : (
                          <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-medium text-gray-600">
                            Standard Feed
                          </span>
                        )}
                        {override && (
                          <span className="text-[10px] font-semibold uppercase text-primary">
                            Override: {override}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Custom Per-Property Inspection Fee */}
                    <div className="pt-2 flex items-center gap-2">
                      <label className="text-[11px] font-medium text-gray-600 shrink-0">
                        Inspection Fee (₦):
                      </label>
                      <Input
                        type="number"
                        min={0}
                        step={500}
                        placeholder="Default"
                        value={feeVal}
                        onChange={(e) =>
                          setFeeInputs({
                            ...feeInputs,
                            [prop.id]: e.target.value,
                          })
                        }
                        className="w-28 rounded-lg border border-gray-300 px-2 py-1 text-xs"
                      />
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() =>
                          handlePropertyOverride(
                            prop.id,
                            override,
                            feeInputs[prop.id]
                              ? Number(feeInputs[prop.id])
                              : null
                          )
                        }
                        className="rounded-lg border border-gray-200 hover:bg-gray-50 px-2.5 py-1 text-[11px] font-semibold text-gray-700 cursor-pointer"
                      >
                        Save Fee
                      </button>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isPending || override === "pinned"}
                      onClick={() => handlePropertyOverride(prop.id, "pinned")}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer",
                        override === "pinned"
                          ? "bg-primary text-white"
                          : "border border-gray-200 hover:bg-gray-50 text-gray-700"
                      )}
                    >
                      <Pin className="w-3.5 h-3.5" /> Pin to Front Page
                    </button>
                    <button
                      type="button"
                      disabled={isPending || override === "excluded"}
                      onClick={() =>
                        handlePropertyOverride(prop.id, "excluded")
                      }
                      className={cn(
                        "inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer",
                        override === "excluded"
                          ? "bg-red-600 text-white"
                          : "border border-gray-200 hover:bg-gray-50 text-gray-700"
                      )}
                    >
                      <EyeOff className="w-3.5 h-3.5" /> Exclude
                    </button>
                    {override !== null && (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handlePropertyOverride(prop.id, null)}
                        className="inline-flex items-center gap-1 rounded-lg border border-gray-200 hover:bg-gray-50 px-2.5 py-1.5 text-xs text-gray-600 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Auto (Plan Default)
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : filteredProducts.length === 0 ? (
        <EmptyState
          title="No published products found"
          message="Approve marketplace products first to feature them on the front page."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredProducts.map((prod) => {
            const override = prod.featuredOverride || null;
            return (
              <div
                key={prod.id}
                className={cn(
                  "rounded-2xl border bg-white p-5 shadow-2xs flex flex-col justify-between gap-4",
                  prod.isFrontPage
                    ? "border-amber-300 bg-amber-50/10"
                    : "border-gray-200"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">
                      {prod.title}
                    </h3>
                    <p className="text-xs text-gray-500">
                      {formatPrice(prod.price, prod.currency || "NGN")} • Qty:{" "}
                      {prod.quantity}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      Vendor: {prod.user?.fullName || prod.user?.email || "N/A"} (
                      {prod.user?.subscription?.plan?.name || "FREE"})
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {prod.isFrontPage ? (
                      <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        Showing on Front Page
                      </span>
                    ) : (
                      <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-medium text-gray-600">
                        Standard Feed
                      </span>
                    )}
                    {override && (
                      <span className="text-[10px] font-semibold uppercase text-primary">
                        Override: {override}
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isPending || override === "pinned"}
                    onClick={() => handleProductOverride(prod.id, "pinned")}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer",
                      override === "pinned"
                        ? "bg-primary text-white"
                        : "border border-gray-200 hover:bg-gray-50 text-gray-700"
                    )}
                  >
                    <Pin className="w-3.5 h-3.5" /> Pin to Front Page
                  </button>
                  <button
                    type="button"
                    disabled={isPending || override === "excluded"}
                    onClick={() => handleProductOverride(prod.id, "excluded")}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer",
                      override === "excluded"
                        ? "bg-red-600 text-white"
                        : "border border-gray-200 hover:bg-gray-50 text-gray-700"
                    )}
                  >
                    <EyeOff className="w-3.5 h-3.5" /> Exclude
                  </button>
                  {override !== null && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleProductOverride(prod.id, null)}
                      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 hover:bg-gray-50 px-2.5 py-1.5 text-xs text-gray-600 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Auto (Plan Default)
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
