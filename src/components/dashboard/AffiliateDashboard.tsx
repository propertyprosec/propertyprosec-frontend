"use client";

import PropertyCard from "../property/PropertyCard";
import ProductCard from "../products/ProductCard";
import { IProperty } from "@/interface/property";
import { IProduct } from "@/interface/product";
import React, { useState } from "react";
import TabbedListingView from "../misc/TabbedListingView";
import { useQueryString } from "@/hooks/useQueryString";
import { useUser } from "@/hooks/useUser";
import { useCopyToClipboard } from "usehooks-ts";
import { toast } from "../ui/use-toast";
import { PRODUCTS_ROUTE, PROPERTIES_ROUTE } from "@/constants/routes";
import { Copy, Plus, Store } from "lucide-react";
import Link from "next/link";

interface Props {
  properties: IProperty[];
  products?: IProduct[];
}

const AffiliateDashboard = ({ properties, products = [] }: Props) => {
  const { getQueryParam } = useQueryString();
  const { user } = useUser();
  const [, copyToClipboard] = useCopyToClipboard();
  const [activeShopTab, setActiveShopTab] = useState<"properties" | "products">(
    "properties"
  );

  const filteredProperties = React.useCallback(() => {
    const availability = getQueryParam("availability") || "all";
    if (availability === "all") {
      return properties;
    }
    return properties.filter(
      (property) => property.availability === availability
    );
  }, [properties, getQueryParam]);

  const filteredProducts = React.useCallback(() => {
    const availability = getQueryParam("availability") || "all";
    if (availability === "all") {
      return products;
    }
    return products.filter((product) => product.availability === availability);
  }, [products, getQueryParam]);

  const handleCopyShopLink = (target: "properties" | "products") => {
    if (!user?.id) return;
    const baseRoute = target === "products" ? PRODUCTS_ROUTE : PROPERTIES_ROUTE;
    const shopUrl = `${window.location.origin}${baseRoute}?aff=${user.id}&shop=true`;
    copyToClipboard(shopUrl)
      .then(() => {
        toast({
          title: `${target === "products" ? "Product" : "Property"} Shop Link Copied!`,
          description:
            "Share this link with buyers to showcase your curated shop and earn commissions.",
          variant: "success",
          duration: 3000,
        });
      })
      .catch(() => {
        toast({
          title: "Copy Failed",
          description: "Failed to copy shop link",
          variant: "destructive",
        });
      });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-5 py-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-sky-50 text-primary flex items-center justify-center shrink-0">
            <Store className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Share Your Curated Shop
            </h2>
            <p className="text-xs text-slate-500">
              Buyers who visit via your shop link automatically keep your
              referral attribution through checkout.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleCopyShopLink("properties")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary/90 transition-colors"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>Copy Property Shop Link</span>
          </button>
          <button
            type="button"
            onClick={() => handleCopyShopLink("products")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-sky-50 px-3.5 py-2 text-xs font-semibold text-primary hover:bg-sky-100 transition-colors"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>Copy Product Shop Link</span>
          </button>
          <Link
            href={PROPERTIES_ROUTE}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Properties</span>
          </Link>
          <Link
            href={PRODUCTS_ROUTE}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Products</span>
          </Link>
        </div>
      </div>

      <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => setActiveShopTab("properties")}
          className={`rounded-lg px-4 py-1.5 text-xs sm:text-sm font-medium transition-colors ${
            activeShopTab === "properties"
              ? "bg-white text-slate-900 shadow-xs font-semibold"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Properties in Shop ({properties.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveShopTab("products")}
          className={`rounded-lg px-4 py-1.5 text-xs sm:text-sm font-medium transition-colors ${
            activeShopTab === "products"
              ? "bg-white text-slate-900 shadow-xs font-semibold"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          Products in Shop ({products.length})
        </button>
      </div>

      {activeShopTab === "properties" ? (
        <TabbedListingView
          items={filteredProperties()}
          title="My Shop — Properties"
          tabs={["available", "sold"]}
          tabDescription="View and manage properties in your affiliate shop."
          emptyStateMessage="You have no properties in your shop yet. Browse the marketplace and click 'Add to My Shop' on any property."
          paramName="availability"
          renderItem={(property: IProperty, index: number) => (
            <PropertyCard key={property.id || index} property={property} />
          )}
        />
      ) : (
        <TabbedListingView
          items={filteredProducts()}
          title="My Shop — Products"
          tabs={["available", "sold"]}
          tabDescription="View and manage products in your affiliate shop."
          emptyStateMessage="You have no products in your shop yet. Browse the products marketplace and click 'Add to My Shop' on any product."
          paramName="availability"
          renderItem={(product: IProduct, index: number) => (
            <ProductCard key={product.id || index} product={product} />
          )}
        />
      )}
    </div>
  );
};

export default AffiliateDashboard;
