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
import { Search } from "lucide-react";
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
      {/* Unboxed Header */}
      <div>
        <TopHeading title="Front-Page Merchandising" />
        <p className="mt-1 text-xs sm:text-sm text-gray-500">
          {activeFrontPageCount} active front-page{" "}
          {activeFrontPageCount === 1 ? "listing" : "listings"} · Pin any
          published item to the front page, exclude it, or set a custom property
          inspection fee.
        </p>
      </div>

      {/* Unified Table Surface */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => setActiveTab("properties")}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors",
                activeTab === "properties"
                  ? "bg-primary text-white shadow-2xs"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              )}
            >
              Properties ({properties.filter((p) => p.isFrontPage).length} of{" "}
              {properties.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("products")}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors",
                activeTab === "products"
                  ? "bg-primary text-white shadow-2xs"
                  : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              )}
            >
              Products ({products.filter((p) => p.isFrontPage).length} of{" "}
              {products.length})
            </button>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              placeholder="Search published listings..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-full rounded-lg border border-gray-300 bg-white pl-9 pr-3 text-xs sm:text-sm"
            />
          </div>
        </div>

        {activeTab === "properties" ? (
          filteredProperties.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No published properties found"
                message="Approve pending properties first to feature them on the front page."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50/80 text-[11px] font-medium uppercase tracking-wider text-gray-500">
                    <th className="py-3 px-4">Property</th>
                    <th className="py-3 px-4">Owner</th>
                    <th className="py-3 px-4 text-right">Price</th>
                    <th className="py-3 px-4">Inspection Fee (₦)</th>
                    <th className="py-3 px-4">Feed Status</th>
                    <th className="py-3 px-4 text-right">Placement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {filteredProperties.map((prop) => {
                    const override = prop.featuredOverride || null;
                    const feeVal =
                      feeInputs[prop.id] !== undefined
                        ? feeInputs[prop.id]
                        : prop.inspectionFee
                          ? String(prop.inspectionFee)
                          : "";

                    return (
                      <tr key={prop.id} className="hover:bg-gray-50/60">
                        <td className="py-3.5 px-4 max-w-[240px]">
                          <p className="font-medium text-gray-900 truncate">
                            {prop.title}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {prop.address}
                          </p>
                        </td>

                        <td className="py-3.5 px-4 max-w-[180px]">
                          <p className="text-xs font-medium text-gray-900 truncate">
                            {prop.user?.fullName || prop.user?.email || "N/A"}
                          </p>
                          <p className="text-[11px] text-gray-400">
                            {prop.user?.subscription?.plan?.name || "FREE"}
                          </p>
                        </td>

                        <td className="py-3.5 px-4 text-right font-semibold text-gray-900 tabular-nums whitespace-nowrap">
                          {formatPrice(prop.price, prop.currency || "NGN")}
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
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
                              className="w-24 h-8 rounded-lg border border-gray-300 px-2.5 text-xs tabular-nums"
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
                              className="h-8 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 px-2.5 text-xs font-medium text-gray-700 cursor-pointer disabled:opacity-50"
                            >
                              Save
                            </button>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-700">
                            <span
                              className={cn(
                                "h-1.5 w-1.5 rounded-full",
                                prop.isFrontPage
                                  ? "bg-emerald-500"
                                  : "bg-gray-300"
                              )}
                            />
                            {prop.isFrontPage ? "Front Page" : "Standard"}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-0.5 text-xs">
                            <button
                              type="button"
                              disabled={isPending || override === null}
                              onClick={() =>
                                handlePropertyOverride(prop.id, null)
                              }
                              className={cn(
                                "px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer",
                                override === null
                                  ? "bg-white text-gray-900 shadow-2xs"
                                  : "text-gray-500 hover:text-gray-900"
                              )}
                            >
                              Auto
                            </button>
                            <button
                              type="button"
                              disabled={isPending || override === "pinned"}
                              onClick={() =>
                                handlePropertyOverride(prop.id, "pinned")
                              }
                              className={cn(
                                "px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer",
                                override === "pinned"
                                  ? "bg-primary text-white shadow-2xs"
                                  : "text-gray-500 hover:text-gray-900"
                              )}
                            >
                              Pin
                            </button>
                            <button
                              type="button"
                              disabled={isPending || override === "excluded"}
                              onClick={() =>
                                handlePropertyOverride(prop.id, "excluded")
                              }
                              className={cn(
                                "px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer",
                                override === "excluded"
                                  ? "bg-red-600 text-white shadow-2xs"
                                  : "text-gray-500 hover:text-gray-900"
                              )}
                            >
                              Exclude
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : filteredProducts.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No published products found"
              message="Approve marketplace products first to feature them on the front page."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50/80 text-[11px] font-medium uppercase tracking-wider text-gray-500">
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Vendor</th>
                  <th className="py-3 px-4 text-right">Price</th>
                  <th className="py-3 px-4">Stock</th>
                  <th className="py-3 px-4">Feed Status</th>
                  <th className="py-3 px-4 text-right">Placement</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm">
                {filteredProducts.map((prod) => {
                  const override = prod.featuredOverride || null;
                  return (
                    <tr key={prod.id} className="hover:bg-gray-50/60">
                      <td className="py-3.5 px-4 max-w-[240px]">
                        <p className="font-medium text-gray-900 truncate">
                          {prod.title}
                        </p>
                        {prod.brand && (
                          <p className="text-xs text-gray-500 truncate">
                            {prod.brand}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-4 max-w-[180px]">
                        <p className="text-xs font-medium text-gray-900 truncate">
                          {prod.user?.fullName || prod.user?.email || "N/A"}
                        </p>
                        <p className="text-[11px] text-gray-400">
                          {prod.user?.subscription?.plan?.name || "FREE"}
                        </p>
                      </td>

                      <td className="py-3.5 px-4 text-right font-semibold text-gray-900 tabular-nums whitespace-nowrap">
                        {formatPrice(prod.price, prod.currency || "NGN")}
                      </td>

                      <td className="py-3.5 px-4 text-xs text-gray-600 tabular-nums whitespace-nowrap">
                        {prod.quantity}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-700">
                          <span
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              prod.isFrontPage
                                ? "bg-emerald-500"
                                : "bg-gray-300"
                            )}
                          />
                          {prod.isFrontPage ? "Front Page" : "Standard"}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-0.5 text-xs">
                          <button
                            type="button"
                            disabled={isPending || override === null}
                            onClick={() => handleProductOverride(prod.id, null)}
                            className={cn(
                              "px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer",
                              override === null
                                ? "bg-white text-gray-900 shadow-2xs"
                                : "text-gray-500 hover:text-gray-900"
                            )}
                          >
                            Auto
                          </button>
                          <button
                            type="button"
                            disabled={isPending || override === "pinned"}
                            onClick={() =>
                              handleProductOverride(prod.id, "pinned")
                            }
                            className={cn(
                              "px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer",
                              override === "pinned"
                                ? "bg-primary text-white shadow-2xs"
                                : "text-gray-500 hover:text-gray-900"
                            )}
                          >
                            Pin
                          </button>
                          <button
                            type="button"
                            disabled={isPending || override === "excluded"}
                            onClick={() =>
                              handleProductOverride(prod.id, "excluded")
                            }
                            className={cn(
                              "px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer",
                              override === "excluded"
                                ? "bg-red-600 text-white shadow-2xs"
                                : "text-gray-500 hover:text-gray-900"
                            )}
                          >
                            Exclude
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
