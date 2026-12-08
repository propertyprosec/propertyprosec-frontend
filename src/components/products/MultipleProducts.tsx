import { IProduct } from "@/interface/product";
import React from "react";
import ProductCard from "./ProductCard";
import EmptyState from "../misc/Empty";
import { isNotAnEmptyArray } from "@/lib/general";

interface Props {
  products: IProduct[];
}

const MultipleProducts = ({ products }: Props) => {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {isNotAnEmptyArray(products) ? (
        products.map((product, index) => (
          <ProductCard key={product.id || index} product={product} />
        ))
      ) : (
        <EmptyState
          title="No products match your criteria"
          message="Try adjusting your search keywords or resetting the active filters."
        />
      )}
    </div>
  );
};

export default MultipleProducts;
