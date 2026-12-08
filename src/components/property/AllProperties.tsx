"use client";

import React, { useState } from "react";
import SearchProperties from "./SearchProperties";
import FilterProperty from "./FilterProperty";
import { IProperty } from "@/interface/property";
import { ICountry } from "@/interface/location";
import { ICategory } from "@/interface/category";
import MultipleProperties from "./MultipleProperties";
import { IMeta } from "@/interface/general";
import CustomPagination from "../misc/CustomPagination";
import { useQueryString } from "@/hooks/useQueryString";
import { useUser } from "@/hooks/useUser";
import { USER_ROLE } from "@/constants/user";
import { MY_LISTING_ROUTE } from "@/constants/routes";
import CustomButton from "../buttons/CustomButton";
import { captureAffiliateFromUrl } from "@/lib/affiliateTracker";
import { Store } from "lucide-react";

interface Props {
  properties: IProperty[];
  country: ICountry;
  categories: ICategory[];
  meta?: IMeta;
}
const AllProperties = (props: Props) => {
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const { getQueryParam, setQueryParam } = useQueryString();
  const { user, isLoggedIn } = useUser();

  React.useEffect(() => {
    captureAffiliateFromUrl();
  }, []);

  const isShopMode = getQueryParam("shop") === "true" || getQueryParam("shop") === "1";

  const canManageProperties =
    isLoggedIn &&
    (user?.role === USER_ROLE.LANDLORD ||
      user?.role === USER_ROLE.DEVELOPER ||
      user?.role === USER_ROLE.LAWYER);

  const handlePageChange = (page: number) => {
    setQueryParam("page", page.toString());
  };

  return (
    <div className="space-y-6">
      <SearchProperties
        showFilterIconOnMobile
        title={isShopMode ? "Affiliate Curated Shop" : "Explore Properties"}
        placeholder="Search by title, city, state, or keyword..."
        onFilterClick={() => setIsFilterOpen(true)}
        totalCount={props.meta?.total}
        actions={
          canManageProperties ? (
            <CustomButton
              as="link"
              href={MY_LISTING_ROUTE}
              variant="outline"
              linkClassName="w-auto px-4 py-2 text-sm"
            >
              My Properties
            </CustomButton>
          ) : undefined
        }
      />

      {isShopMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-3 text-sm text-sky-900">
          <div className="flex items-center gap-2">
            <Store className="h-4 w-4 text-primary shrink-0" />
            <span>
              You are viewing curated properties from an Affiliate Shop. Referral attribution is active.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setQueryParam("shop", "")}
            className="text-xs font-semibold text-primary hover:underline"
          >
            Browse All Marketplace Properties →
          </button>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-start gap-6">
        <FilterProperty
          country={props.country}
          categories={props.categories}
          isOpen={isFilterOpen}
          onClose={() => setIsFilterOpen(false)}
          wrapperClass="md:w-72 shrink-0 md:sticky md:top-20"
        />

        <div className="flex-1 min-w-0">
          <MultipleProperties properties={props.properties} />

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

export default AllProperties;
