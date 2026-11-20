"use client";

import React from "react";
import TabbedListingView from "../misc/TabbedListingView";
import { IProduct } from "@/interface/product";
import ProductCard from "../products/ProductCard";
import { IMeta } from "@/interface/general";

interface Props {
  products: IProduct[];
  meta?: IMeta;
}

const AdminProducts = (props: Props) => {
  return (
    <TabbedListingView
      items={props.products}
      title="Products Management"
      subtitle="Review, approve, and manage product listings submitted across the marketplace."
      tabs={["all", "pending", "published", "sold", "rejected"]}
      tabDescription="Filter product listings by moderation status."
      emptyStateMessage="No product listings match this status."
      renderItem={(product: IProduct, index: number) => (
        <ProductCard key={product.id || index} product={product} />
      )}
      meta={props.meta}
    />
  );
};

export default AdminProducts;
