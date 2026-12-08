"use client";

import React, { useState } from "react";
import SearchProperties from "../property/SearchProperties";
import FilterProducts from "./FilterProducts";
import { IProduct } from "@/interface/product";
import { ICountry } from "@/interface/location";
import { ICategory } from "@/interface/category";
import MultipleProducts from "./MultipleProducts";
import { IMeta } from "@/interface/general";
import CustomPagination from "../misc/CustomPagination";
import { useQueryString } from "@/hooks/useQueryString";
import { useUser } from "@/hooks/useUser";
import { USER_ROLE } from "@/constants/user";
import { MY_PRODUCTS_ROUTE } from "@/constants/routes";
import CustomButton from "../buttons/CustomButton";
import { captureAffiliateFromUrl } from "@/lib/affiliateTracker";
import { Store } from "lucide-react";

interface Props {
  products: IProduct[];
  country: ICountry;
  categories: ICategory[];
  meta?: IMeta;
}

const AllProducts = (props: Props) => {
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const { getQueryParam, setQueryParam } = useQueryString();
  const { user, isLoggedIn } = useUser();

  React.useEffect(() => {
    captureAffiliateFromUrl();
  }, []);

  const isShopMode =
    getQueryParam("shop") === "true" || getQueryParam("shop") === "1";

  const canManageProducts =
    isLoggedIn && user?.role && user.role !== USER_ROLE.BUYER;

  const handlePageChange = (page: number) => {
    setQueryParam("page", page.toString());
  };

  return (
    <div className="space-y-6">
      <SearchProperties
        showFilterIconOnMobile
        title={isShopMode ? "Affiliate Curated Product Shop" : "Products Marketplace"}
        placeholder="Search products by name, brand, model, or keyword..."
        onFilterClick={() => setIsFilterOpen(true)}
        totalCount={props.meta?.total}
        actions={
          canManageProducts ? (
            <CustomButton
              as="link"
              href={MY_PRODUCTS_ROUTE}
              variant="outline"
              linkClassName="w-auto px-4 py-2 text-sm"
            >
              My Products
            </CustomButton>
          ) : undefined
        }
      />

      {isShopMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-3 text-sm text-sky-900">
          <div className="flex items-center gap-2">
            <Store className="h-4 w-4 text-primary shrink-0" />
            <span>
              You are viewing curated products from an Affiliate Shop. Referral
              attribution is active.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setQueryParam("shop", "")}
            className="text-xs font-semibold text-primary hover:underline"
          >
            Browse All Marketplace Products →
          </button>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-start gap-6">
        <FilterProducts
          country={props.country}
          categories={props.categories}
          isOpen={isFilterOpen}
          onClose={() => setIsFilterOpen(false)}
          wrapperClass="md:w-72 shrink-0 md:sticky md:top-20"
        />

        <div className="flex-1 min-w-0">
          <MultipleProducts products={props.products} />

          {props.meta && props.meta.lastPage > 1 && (
            <div className="mt-8">
              <CustomPagination
                currentPage={props.meta.currentPage}
                totalPages={props.meta.lastPage}
                onPageChange={handlePageChange}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AllProducts;
