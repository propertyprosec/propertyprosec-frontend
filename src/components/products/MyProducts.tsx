"use client";

import React, { useState } from "react";
import ProductCard from "./ProductCard";
import { IProduct } from "@/interface/product";
import TabbedListingView from "../misc/TabbedListingView";
import { IMeta } from "@/interface/general";
import CustomButton from "../buttons/CustomButton";
import { PRODUCTS_ROUTE, UPLOAD_PRODUCT_ROUTE } from "@/constants/routes";
import { Plus, ArrowUpRight, ShieldCheck, ChevronUp, ChevronDown } from "lucide-react";
import EscrowOrdersManager from "../orders/EscrowOrdersManager";

interface Props {
  products: IProduct[];
  meta?: IMeta;
}

const MyProducts = ({ products, meta }: Props) => {
  const [showOrders, setShowOrders] = useState(false);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-xs">
        <button
          type="button"
          onClick={() => setShowOrders((prev) => !prev)}
          className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-gray-50 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-primary" />
            <div>
              <p className="text-sm font-semibold text-gray-900">
                Vendor Escrow Orders & Buyer Delivery Details
              </p>
              <p className="text-xs text-gray-500">
                View paid product orders, buyer delivery addresses, and mark deliveries complete.
              </p>
            </div>
          </div>
          {showOrders ? (
            <ChevronUp className="w-4 h-4 text-gray-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-gray-500" />
          )}
        </button>
        {showOrders && (
          <div className="border-t border-gray-100 p-5 bg-gray-50/40">
            <EscrowOrdersManager mode="vendor" />
          </div>
        )}
      </div>

      <TabbedListingView
      items={products}
      title="My Products"
      subtitle="Manage your product inventory, pricing, and moderation status."
      headerActions={
        <>
          <CustomButton
            as="link"
            href={PRODUCTS_ROUTE}
            variant="outline"
            linkClassName="w-auto inline-flex items-center gap-1.5 px-4 py-2 text-sm"
          >
            <span>Browse Marketplace</span>
            <ArrowUpRight className="w-4 h-4" />
          </CustomButton>
          <CustomButton
            as="link"
            href={UPLOAD_PRODUCT_ROUTE}
            variant="primary"
            linkClassName="w-auto inline-flex items-center gap-1.5 px-4 py-2 text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>New Product</span>
          </CustomButton>
        </>
      }
      tabs={["all", "pending", "published", "closed", "rejected", "sold"]}
      tabDescription="Filter your products by approval, archived, or availability status. Renewing an expired subscription restores archived listings."
      emptyStateTitle="No products in this view"
      emptyStateMessage="You haven't uploaded any products matching this status yet. List building materials, fixtures, or home equipment to reach buyers."
      emptyStateAction={
        <CustomButton
          as="link"
          href={UPLOAD_PRODUCT_ROUTE}
          variant="primary"
          linkClassName="w-auto inline-flex items-center gap-1.5 px-5 py-2.5 text-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Post Your First Product</span>
        </CustomButton>
      }
      renderItem={(product: IProduct, index: number) => (
        <ProductCard
          key={product.id || index}
          product={product}
          showModerationStatus
        />
      )}
      meta={meta}
      />
    </div>
  );
};

export default MyProducts;
