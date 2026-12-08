"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import CustomButton from "../buttons/CustomButton";
import { Circle, X, CheckCircle2 } from "lucide-react";
import { ICategory } from "@/interface/category";
import { ICountry } from "@/interface/location";
import { cn } from "@/lib/utils";
import { useQueryString } from "@/hooks/useQueryString";
import { safeJsonParse } from "@/lib/general";

interface Props {
  country: ICountry;
  categories: ICategory[];
  isOpen?: boolean;
  onClose?: () => void;
  wrapperClass?: string;
}

const CONDITIONS = [
  { id: "new", name: "New" },
  { id: "used", name: "Used" },
  { id: "refurbished", name: "Refurbished" },
];

const PRICING = [
  { id: "50000-", name: "Under ₦50,000" },
  { id: "100000-", name: "Under ₦100,000" },
  { id: "500000-", name: "Under ₦500,000" },
  { id: "500000+", name: "Over ₦500,000" },
];

const FilterProducts = ({
  country,
  categories,
  isOpen = false,
  onClose,
  ...props
}: Props) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { getQueryParam } = useQueryString();

  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedConditions, setSelectedConditions] = useState<string[]>([]);
  const [selectedLocations, setSelectedLocations] = useState<string[]>([]);
  const [selectedPricing, setSelectedPricing] = useState<string[]>([]);

  useEffect(() => {
    const categoryIds = getQueryParam("categories")
      ? safeJsonParse<string[]>(getQueryParam("categories") || "[]", [])
      : [];
    const conditionIds = getQueryParam("condition")
      ? safeJsonParse<string[]>(getQueryParam("condition") || "[]", [])
      : [];
    const locationIds = getQueryParam("locations")
      ? safeJsonParse<string[]>(getQueryParam("locations") || "[]", [])
      : [];
    const pricingIds = getQueryParam("pricing")
      ? safeJsonParse<string[]>(getQueryParam("pricing") || "[]", [])
      : [];

    setSelectedCategories(Array.isArray(categoryIds) ? categoryIds : []);
    setSelectedConditions(Array.isArray(conditionIds) ? conditionIds : []);
    setSelectedLocations(Array.isArray(locationIds) ? locationIds : []);
    setSelectedPricing(Array.isArray(pricingIds) ? pricingIds : []);
  }, [searchParams, categories, country?.states, getQueryParam]);

  const updateQueryParams = (
    categoriesList: string[],
    conditionsList: string[],
    locationsList: string[],
    pricingList: string[]
  ) => {
    const params = new URLSearchParams(searchParams.toString());

    if (categoriesList.length > 0) {
      params.set("categories", JSON.stringify(categoriesList));
    } else {
      params.delete("categories");
    }

    if (conditionsList.length > 0) {
      params.set("condition", JSON.stringify(conditionsList));
    } else {
      params.delete("condition");
    }

    if (locationsList.length > 0) {
      params.set("locations", JSON.stringify(locationsList));
    } else {
      params.delete("locations");
    }

    if (pricingList.length > 0) {
      params.set("pricing", JSON.stringify(pricingList));
    } else {
      params.delete("pricing");
    }

    params.delete("page");
    router.push(`?${params.toString()}`, { scroll: false });
  };

  const handleApplyFilter = () => {
    updateQueryParams(
      selectedCategories,
      selectedConditions,
      selectedLocations,
      selectedPricing
    );
    onClose?.();
  };

  const handleResetFilters = () => {
    setSelectedCategories([]);
    setSelectedConditions([]);
    setSelectedLocations([]);
    setSelectedPricing([]);
    updateQueryParams([], [], [], []);
    onClose?.();
  };

  const activeFilterCount =
    selectedCategories.length +
    selectedConditions.length +
    selectedLocations.length +
    selectedPricing.length;

  const hasActiveFilters = activeFilterCount > 0;

  return (
    <aside
      className={cn(
        `
      fixed inset-0 z-50 bg-white md:relative md:z-auto md:bg-white md:rounded-xl md:border md:border-gray-200 md:shadow-sm flex flex-col overflow-hidden
      ${isOpen ? "flex" : "hidden md:flex"}
    `,
        props.wrapperClass
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <h2 className="text-gray-900 font-semibold text-base">Filters</h2>
          {hasActiveFilters && (
            <span className="inline-flex items-center justify-center px-2 py-0.5 text-xs font-semibold rounded-full bg-primary/10 text-primary">
              {activeFilterCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs font-medium text-gray-500 hover:text-gray-900 transition-colors"
            >
              Reset
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100 md:hidden"
            aria-label="Close filters"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Scrollable content */}
      <div className="p-5 flex flex-col gap-5 overflow-y-auto flex-1 max-h-[calc(100vh-10rem)] md:max-h-[calc(100vh-14rem)]">
        <FilterItem
          title="Category"
          items={categories || []}
          selectedItems={selectedCategories}
          onSelectionChange={setSelectedCategories}
        />
        <FilterItem
          title="Condition"
          items={CONDITIONS}
          selectedItems={selectedConditions}
          onSelectionChange={setSelectedConditions}
        />
        <FilterItem
          title="Location"
          items={
            country?.states?.map((s) => ({
              id: String(s.id),
              name: s.name,
            })) || []
          }
          selectedItems={selectedLocations}
          onSelectionChange={setSelectedLocations}
        />
        <FilterItem
          title="Price Range"
          items={PRICING}
          selectedItems={selectedPricing}
          onSelectionChange={setSelectedPricing}
          multiple={false}
        />
      </div>

      <div className="p-4 bg-gray-50/80 border-t border-gray-100">
        <CustomButton
          variant="primary"
          onClick={handleApplyFilter}
          className="w-full"
        >
          Apply Filters
        </CustomButton>
      </div>
    </aside>
  );
};

export default FilterProducts;

interface Item {
  id: string;
  name: string;
}

interface FilterItemProps<T extends Item> {
  title: string;
  items: T[];
  selectedItems: string[];
  onSelectionChange: (items: string[]) => void;
  multiple?: boolean;
}

const FilterItem = <T extends Item>(props: FilterItemProps<T>) => {
  const [showAll, setShowAll] = useState(false);
  const INITIAL_ITEMS_TO_SHOW = 5;
  const { multiple = true } = props;

  const displayedItems = showAll
    ? props.items
    : props.items.slice(0, INITIAL_ITEMS_TO_SHOW);
  const hasMoreItems = props.items.length > INITIAL_ITEMS_TO_SHOW;

  const formatName = (name: string) => {
    return name === "Abuja Federal Capital Territory" ? "Abuja" : name;
  };

  const isSelected = (item: T) =>
    props.selectedItems.some((id) => String(id) === String(item.id));

  const toggleItem = (item: T) => {
    const itemId = String(item.id);
    let newSelectedItems: string[];

    if (isSelected(item)) {
      newSelectedItems = props.selectedItems.filter(
        (id) => String(id) !== itemId
      );
    } else if (multiple) {
      newSelectedItems = [...props.selectedItems, itemId];
    } else {
      newSelectedItems = [itemId];
    }

    props.onSelectionChange(newSelectedItems);
  };

  return (
    <div className="border-b border-gray-200 pb-4">
      <h2 className="mb-4 text-[1.1rem] font-semibold text-gray-800 tracking-wide">
        {props.title}
      </h2>
      <ul className="space-y-3">
        {displayedItems.map((item) => (
          <li
            key={item.id}
            onClick={() => toggleItem(item)}
            className={`
              flex items-center gap-3 text-[0.95rem] transition-all duration-200 cursor-pointer group
              ${
                isSelected(item)
                  ? "text-primary font-medium"
                  : "text-gray-600 hover:text-gray-900"
              }
            `}
          >
            {isSelected(item) ? (
              <CheckCircle2 className="block size-[1.125rem] shrink-0 text-primary" />
            ) : (
              <Circle className="block size-[1.125rem] shrink-0 text-gray-400 group-hover:text-primary/60 transition-colors duration-200" />
            )}
            <span className="block">{formatName(item.name)}</span>
          </li>
        ))}
      </ul>
      {hasMoreItems && (
        <button
          type="button"
          className="mt-3 text-sm font-medium text-primary hover:text-primary/80 transition-colors duration-200"
          onClick={() => setShowAll(!showAll)}
        >
          {showAll ? "Show less" : "Show more"}
        </button>
      )}
    </div>
  );
};
