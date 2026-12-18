"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { PRODUCTS_ROUTE } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/payment";
import { resolvePreviewImageUrl } from "@/lib/files";
import {
  formatProductUnit,
  IProduct,
  parseProductMeta,
} from "@/interface/product";
import { Layers, MapPin, Package, Tag } from "lucide-react";

interface Props {
  product: IProduct;
  className?: string;
  showModerationStatus?: boolean;
}

const formatCondition = (condition?: string) => {
  switch (condition) {
    case "new":
      return "New";
    case "used":
      return "Used";
    case "refurbished":
      return "Refurbished";
    default:
      return "Standard";
  }
};

const getModerationBadgeClass = (status?: string) => {
  switch (status) {
    case "published":
      return "bg-emerald-600 text-white";
    case "pending":
      return "bg-amber-500 text-white";
    case "rejected":
      return "bg-red-600 text-white";
    default:
      return "bg-gray-700 text-white";
  }
};

const ProductCard = ({ product, className, showModerationStatus }: Props) => {
  const imageUrl =
    resolvePreviewImageUrl(product.defaultImageUrl, product.files) || null;
  const meta = parseProductMeta(product.meta);
  const isService = product.category?.name?.toLowerCase() === "services";
  const showCondition = !isService && product.condition !== "not_applicable";
  const unitLabel =
    meta.unit && meta.unit !== "piece" ? formatProductUnit(meta.unit) : null;
  const locationLabel =
    product.city?.name && product.state?.name
      ? `${product.city.name}, ${product.state.name}`
      : product.state?.name || product.address || "Nigeria";

  return (
    <Link
      href={`${PRODUCTS_ROUTE}/${product.id}`}
      className={cn(
        "group flex flex-col rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm hover:shadow-md hover:border-gray-300 transition-all duration-200 relative",
        className
      )}
      aria-label={`View details for ${product.title}`}
      prefetch={false}
    >
      {/* Image Header */}
      <div className="relative h-52 w-full overflow-hidden bg-gray-100">
        {imageUrl ? (
          <Image
            alt={product.title || "Product image"}
            width={400}
            height={240}
            src={imageUrl}
            className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        ) : (
          <div className="h-full w-full flex flex-col items-center justify-center text-gray-400 gap-1.5">
            <Package className="w-8 h-8 stroke-[1.5]" />
            <span className="text-xs">No image available</span>
          </div>
        )}

        {/* Top Left Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          {product.category?.name && (
            <span className="bg-grey9/85 backdrop-blur-sm text-white text-[11px] font-medium px-2.5 py-1 rounded-md line-clamp-1 max-w-[150px]">
              {product.category.name}
            </span>
          )}
          {showCondition && (
            <span className="bg-white/95 backdrop-blur-sm text-gray-800 border border-gray-200/80 text-[11px] font-medium px-2 py-0.5 rounded-md shadow-sm">
              {formatCondition(product.condition)}
            </span>
          )}
        </div>

        {/* Top Right Badges */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          {product.availability === "sold" ? (
            <span className="bg-red-600 text-white text-[11px] px-2.5 py-1 rounded-md font-semibold uppercase tracking-wide shadow-sm">
              Sold
            </span>
          ) : (
            showModerationStatus &&
            product.status && (
              <span
                className={cn(
                  "text-[11px] px-2.5 py-1 rounded-md font-semibold uppercase tracking-wide shadow-sm",
                  getModerationBadgeClass(product.status)
                )}
              >
                {product.status}
              </span>
            )
          )}
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-baseline justify-between gap-2 mb-1.5">
            <p className="text-lg font-bold text-primary tracking-tight">
              {formatPrice(product.price, product.currency || "NGN")}
              {unitLabel && (
                <span className="text-xs font-normal text-gray-500 ml-1">
                  / {unitLabel}
                </span>
              )}
            </p>
            {product.negotiable && (
              <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                Negotiable
              </span>
            )}
          </div>

          <h3 className="font-semibold text-gray-900 text-base line-clamp-1 group-hover:text-primary transition-colors">
            {product.title}
          </h3>

          {locationLabel && (
            <div className="mt-1.5 flex items-center gap-1 text-xs text-gray-500">
              <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
              <span className="line-clamp-1">{locationLabel}</span>
            </div>
          )}
        </div>

        {/* Footer Specs */}
        <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between gap-3 text-xs text-gray-600">
          {isService ? (
            <div className="inline-flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-gray-400" />
              <span>{product.subcategory?.name || "Service"}</span>
            </div>
          ) : (
            <>
              {showCondition && (
                <div className="inline-flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-gray-400" />
                  <span>{formatCondition(product.condition)}</span>
                </div>
              )}

              <div className="inline-flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-gray-400" />
                <span>
                  Stock:{" "}
                  <strong className="font-semibold text-gray-800">
                    {product.quantity ?? 1}
                  </strong>
                </span>
              </div>

              {meta.minOrderQuantity && Number(meta.minOrderQuantity) > 1 ? (
                <span className="truncate font-medium text-gray-700">
                  Min. Order: {meta.minOrderQuantity}
                </span>
              ) : (
                product.brand && (
                  <span className="truncate max-w-[90px] font-medium text-gray-700">
                    {product.brand}
                  </span>
                )
              )}
            </>
          )}
        </div>
      </div>
    </Link>
  );
};

export default ProductCard;
