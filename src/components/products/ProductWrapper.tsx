"use client";

import React from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { IProduct } from "@/interface/product";
import { useRouter } from "next/navigation";
import ProductImageGallery from "./ProductImageGallery";
import ProductDetails from "./ProductDetails";
import ProductCard from "./ProductCard";
import { PRODUCTS_ROUTE } from "@/constants/routes";
import { captureAffiliateFromUrl } from "@/lib/affiliateTracker";

interface Props {
  product: IProduct;
  isInAffiliateShop?: boolean;
  similarProducts?: IProduct[];
}

const ProductWrapper = ({
  product,
  isInAffiliateShop,
  similarProducts = [],
}: Props) => {
  const router = useRouter();

  React.useEffect(() => {
    captureAffiliateFromUrl();
  }, []);

  return (
    <div className="space-y-8">
      <div className="bg-white p-5 sm:p-8 rounded-2xl border border-gray-200 shadow-sm">
        <div className="border-b border-gray-100 mb-6 pb-4 flex items-center justify-between gap-4">
          <button
            type="button"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
            onClick={() => router.back()}
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back to products</span>
          </button>

          {product?.category?.name && (
            <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2.5 py-1 rounded-md">
              {product.category.name}
            </span>
          )}
        </div>

        <div className="lg:grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 mb-6 lg:mb-0 lg:sticky lg:top-24 lg:self-start">
            <ProductImageGallery product={product} />
          </div>

          <div className="lg:col-span-5">
            <ProductDetails
              product={product}
              isInAffiliateShop={isInAffiliateShop}
            />
          </div>
        </div>
      </div>

      {similarProducts.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg sm:text-xl font-semibold text-gray-900">
              Similar Products
            </h2>
            <Link
              href={PRODUCTS_ROUTE}
              className="text-sm font-medium text-primary hover:underline"
            >
              View all
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {similarProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default ProductWrapper;
