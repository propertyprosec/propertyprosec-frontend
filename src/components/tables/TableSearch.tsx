"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import SearchBar from "../misc/SearchBar";
import { useDebounceCallback } from "usehooks-ts";
import { cn } from "@/lib/utils";

interface TableSearchProps {
  title?: string;
  placeholder?: string;
  searchParam?: string;
  className?: string;
  debounceTime?: number;
  onSearch?: (value: string) => void;
  rightSlot?: React.ReactNode;
}

export default function TableSearch({
  title,
  placeholder = "Search...",
  searchParam = "search",
  className = "",
  debounceTime = 400,
  onSearch,
  rightSlot,
}: TableSearchProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentSearch = searchParams.get(searchParam) || "";

  const [searchValue, setSearchValue] = useState(currentSearch);

  const debouncedSearch = useDebounceCallback((value: string) => {
    updateSearchParam(value);
  }, debounceTime);

  const updateSearchParam = useCallback(
    (value: string) => {
      const params = new URLSearchParams(searchParams.toString());

      if (value) {
        params.set(searchParam, value);
      } else {
        params.delete(searchParam);
      }

      router.push(`?${params.toString()}`, { scroll: false });

      if (onSearch) {
        onSearch(value);
      }
    },
    [searchParam, searchParams, router, onSearch]
  );

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      updateSearchParam(searchValue);
    }
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchValue(value);
    debouncedSearch(value);
  };

  const handleSearch = () => {
    updateSearchParam(searchValue);
  };

  return (
    <div className={cn("mb-5", className)}>
      {title && (
        <h2 className="text-base font-semibold text-gray-900 mb-3">{title}</h2>
      )}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SearchBar
          placeholder={placeholder}
          searchValue={searchValue}
          onSearchChange={handleSearchChange}
          onKeyPress={handleKeyPress}
          onSearch={handleSearch}
          wrapperClass="flex-1"
        />
        {rightSlot && (
          <div className="flex items-center gap-2.5 shrink-0">{rightSlot}</div>
        )}
      </div>
    </div>
  );
}

