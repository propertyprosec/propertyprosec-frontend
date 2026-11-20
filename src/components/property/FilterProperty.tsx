"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import CustomButton from "../buttons/CustomButton";
import { Circle, X, CheckCircle2 } from "lucide-react";
import { ICategory } from "@/interface/category";
import { ICountry } from "@/interface/location";
import { cn } from "@/lib/utils";
import { useQueryString } from "@/hooks/useQueryString";

interface Props {
  country: ICountry;
  categories: ICategory[];
  isOpen?: boolean;
  onClose?: () => void;
  wrapperClass?: string;
  onFiltersApplied?: (data: any) => void; // Add callback prop
}

const FilterProperty = ({
  country,
  categories,
  isOpen = false,
  onClose,
  onFiltersApplied,
  ...props
}: Props) => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const { getQueryParam } = useQueryString();

  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedLocations, setSelectedLocations] = useState<string[]>([]);
  const [selectedPricing, setSelectedPricing] = useState<string[]>([]);

  useEffect(() => {
    const categoryIds = getQueryParam("categories")
      ? JSON.parse(getQueryParam("categories") || "[]")
      : [];
    const locationIds = getQueryParam("locations")
      ? JSON.parse(getQueryParam("locations") || "[]")
      : [];
    const pricingIds = getQueryParam("pricing")
      ? JSON.parse(getQueryParam("pricing") || "[]")
      : [];

    setSelectedCategories(categoryIds);
    setSelectedLocations(locationIds);
    setSelectedPricing(pricingIds);
  }, [searchParams, categories, country?.states, getQueryParam]);

  // console.log(selectedCategories);

  const updateQueryParams = (
    categories: string[],
    locations: string[],
    pricing: string[]
  ) => {
    const params = new URLSearchParams(searchParams.toString());

    if (categories.length > 0) {
      params.set("categories", JSON.stringify(categories));
    } else {
      params.delete("categories");
    }

    if (locations.length > 0) {
      params.set("locations", JSON.stringify(locations));
    } else {
      params.delete("locations");
    }

    if (pricing.length > 0) {
      params.set("pricing", JSON.stringify(pricing));
    } else {
      params.delete("pricing");
    }

    router.push(`?${params.toString()}`, { scroll: false });
  };

  const handleApplyFilter = async () => {
    updateQueryParams(selectedCategories, selectedLocations, selectedPricing);
    onClose?.();
  };

  const handleResetFilters = () => {
    setSelectedCategories([]);
    setSelectedLocations([]);
    setSelectedPricing([]);
    updateQueryParams([], [], []);
    onClose?.();
  };

  const activeFilterCount =
    selectedCategories.length + selectedLocations.length + selectedPricing.length;

  const pricing = [
    {
      id: "100000-",
      name: "Under ₦100,000",
    },
    {
      id: "150000-",
      name: "Under ₦150,000",
    },
    {
      id: "200000-",
      name: "Under ₦200,000",
    },
    {
      id: "200000+",
      name: "Over ₦200,000",
    },
  ];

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
          {activeFilterCount > 0 && (
            <span className="inline-flex items-center justify-center px-2 py-0.5 text-xs font-semibold rounded-full bg-primary/10 text-primary">
              {activeFilterCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {activeFilterCount > 0 && (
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
          onSelectionChange={(data) => {
            setSelectedCategories(data);
          }}
        />
        <FilterItem
          title="Location"
          items={country?.states || []}
          selectedItems={selectedLocations}
          onSelectionChange={(data) => {
            setSelectedLocations(data);
          }}
        />
        <FilterItem
          title="Price Range"
          items={pricing || []}
          selectedItems={selectedPricing}
          onSelectionChange={(data) => {
            setSelectedPricing(data);
          }}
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

export default FilterProperty;

interface Item {
  id: string;
  name: string;
}

interface FilterItemProps<T extends Item> {
  title: string;
  items: T[];
  selectedItems: string[];
  onSelectionChange: (items: string[]) => void;
  multiple?: boolean; // New prop with default value of true
}

const FilterItem = <T extends Item>(props: FilterItemProps<T>) => {
  const [showAll, setShowAll] = useState(false);
  const INITIAL_ITEMS_TO_SHOW = 5;
  const { multiple = true } = props; // Default to true if not provided

  const displayedItems = showAll
    ? props.items
    : props.items.slice(0, INITIAL_ITEMS_TO_SHOW);
  const hasMoreItems = props.items.length > INITIAL_ITEMS_TO_SHOW;

  const formatName = (name: string) => {
    return name === "Abuja Federal Capital Territory" ? "Abuja" : name;
  };

  const toggleItem = (item: T) => {
    let newSelectedItems: string[];

    if (isSelected(item)) {
      // If item is already selected, remove it
      newSelectedItems = props.selectedItems.filter((id) => id !== item.id);
    } else {
      // If item is not selected
      if (multiple) {
        // If multiple selection is allowed, add to existing selection
        newSelectedItems = [...props.selectedItems, item.id];
      } else {
        // If multiple selection is not allowed, replace existing selection
        newSelectedItems = [item.id];
      }
    }

    props.onSelectionChange(newSelectedItems);
  };

  const isSelected = (item: T) =>
    props.selectedItems.some((id) => id === item.id);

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
              ${isSelected(item)
                ? "text-primary font-medium"
                : "text-gray-600 hover:text-gray-900"
              }
            `}
          >
            {isSelected(item) ? (
              <CheckCircle2 className="block size-[1.125rem] text-primary" />
            ) : (
              <Circle className="block size-[1.125rem] text-gray-400 group-hover:text-primary/60 transition-colors duration-200" />
            )}
            <span className="block">{formatName(item.name)}</span>
          </li>
        ))}
      </ul>
      {hasMoreItems && (
        <button
          className="mt-3 text-sm font-medium text-primary hover:text-primary/80 transition-colors duration-200"
          onClick={() => setShowAll(!showAll)}
        >
          {showAll ? "Show less" : "Show more"}
        </button>
      )}
    </div>
  );
};
