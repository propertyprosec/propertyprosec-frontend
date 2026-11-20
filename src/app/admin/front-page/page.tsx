import React from "react";
import { fetchAllProperties } from "@/services/properties.service";
import { fetchAllProducts } from "@/services/product.service";
import PropertyCard from "@/components/property/PropertyCard";
import ProductCard from "@/components/products/ProductCard";
import { IProperty } from "@/interface/property";
import { IProduct } from "@/interface/product";
import EmptyState from "@/components/misc/Empty";

export const metadata = {
  title: "Front Page Listings",
};

export default async function AdminFrontPage() {
  const [propertiesRes, productsRes] = await Promise.all([
    fetchAllProperties(
      { frontPage: "true", limit: 12 },
      { cache: "no-cache" }
    ),
    fetchAllProducts(
      { frontPage: "true", limit: 12 },
      { cache: "no-cache" }
    ),
  ]);

  const frontPageProperties = ((propertiesRes?.data?.data || []) as (IProperty & {
    isFrontPage?: boolean;
  })[]).filter((item) => item.isFrontPage);

  const frontPageProducts = ((productsRes?.data?.data || []) as (IProduct & {
    isFrontPage?: boolean;
  })[]).filter((item) => item.isFrontPage);

  return (
    <div className="space-y-8">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs">
        <h1 className="text-2xl font-bold text-gray-900">
          Front Page Display (Bronze Tier)
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Published properties and marketplace products from active Bronze
          (₦200,000/month) subscribers automatically receive front page display.
        </p>
      </div>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">
            Front Page Properties ({frontPageProperties.length})
          </h2>
        </div>

        {frontPageProperties.length === 0 ? (
          <EmptyState
            title="No Bronze-tier front page properties yet"
            message="Properties uploaded by active Bronze subscribers will appear here automatically."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {frontPageProperties.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">
            Front Page Products ({frontPageProducts.length})
          </h2>
        </div>

        {frontPageProducts.length === 0 ? (
          <EmptyState
            title="No Bronze-tier front page products yet"
            message="Products uploaded by active Bronze subscribers will appear here automatically."
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {frontPageProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
