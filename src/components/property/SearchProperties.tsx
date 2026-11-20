"use client";

import React, { useCallback } from "react";
import SearchInput from "../inputs/SearchInput";
import CustomButton from "../buttons/CustomButton";
import FilterIcon from "../icons/Filter";
import { cn } from "@/lib/utils";
import { useQueryString } from "@/hooks/useQueryString";
import { useDebounceCallback } from "usehooks-ts";

interface Props {
  showFilterIconOnMobile?: boolean;
  title: string;
  titleClass?: string;
  placeholder: string;
  onFilterClick?: () => void;
  onSearch?: (searchTerm: string) => void;
  debounceTime?: number;
  minSearchLength?: number;
  className?: string;
  totalCount?: number;
  actions?: React.ReactNode;
}

const SearchItems = ({
  showFilterIconOnMobile = false,
  title,
  titleClass,
  placeholder,
  onFilterClick,
  onSearch,
  debounceTime = 500,
  minSearchLength = 2,
  className,
  totalCount,
  actions,
}: Props) => {
  const [searchTerm, setSearchTerm] = React.useState("");
  const [value, setValue] = React.useState("");

  const debounced = useDebounceCallback(setValue, debounceTime);

  const { setQueryParam } = useQueryString();

  const handleSearch = useCallback(
    (text: string) => {
      if (text.length < minSearchLength) {
        onSearch?.("");
        setQueryParam("search", "");
        return;
      }
      onSearch?.(text);
      setQueryParam("search", text);
    },
    [minSearchLength, onSearch, setQueryParam]
  );

  React.useEffect(() => {
    handleSearch(value);
  }, [value, handleSearch]);

  return (
    <div
      className={cn(
        "bg-white p-5 sm:p-6 rounded-xl border border-gray-200 shadow-sm",
        className
      )}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h1
            className={cn(
              "text-xl sm:text-2xl font-bold text-gray-900 tracking-tight",
              titleClass
            )}
          >
            {title}
          </h1>
          {typeof totalCount === "number" && (
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Showing {totalCount} {totalCount === 1 ? "listing" : "listings"}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {actions}
          </div>
        )}
      </div>

      <div className="flex items-center w-full gap-2.5">
        {showFilterIconOnMobile && (
          <button
            type="button"
            onClick={onFilterClick}
            className="md:hidden inline-flex items-center justify-center h-11 px-3.5 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 transition-colors shrink-0 gap-1.5 text-sm font-medium"
            aria-label="Open filters"
          >
            <FilterIcon />
            <span className="hidden xs:inline">Filters</span>
          </button>
        )}
        <SearchInput
          placeholder={placeholder}
          wrapperClass="w-full"
          inputClass="bg-white h-11"
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            debounced(e.target.value);
          }}
          onKeyPress={(e) => e.key === "Enter" && handleSearch(searchTerm)}
        />
        <CustomButton
          className="h-11 px-5 shrink-0"
          onClick={() => handleSearch(searchTerm)}
        >
          Search
        </CustomButton>
      </div>
    </div>
  );
};

export default SearchItems;
