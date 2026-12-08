"use client";

import { useQueryString } from "@/hooks/useQueryString";
import { cn } from "@/lib/utils";
import { startCase } from "lodash";
import { ChevronDown, ListFilter } from "lucide-react";
import React from "react";

interface Props {
  text?: string;
  tabs: string[];
  paramName?: string;
  compactThreshold?: number;
}

const ListingTabs = ({
  text,
  tabs,
  paramName = "status",
  compactThreshold = 6,
}: Props) => {
  const { getQueryParam, setQueryParam } = useQueryString();

  const param = getQueryParam(paramName) || tabs[0];
  const useDropdown = tabs.length >= compactThreshold;

  return (
    <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
      {text ? (
        <p className="text-xs sm:text-sm text-gray-500">{text}</p>
      ) : (
        <span />
      )}

      {useDropdown ? (
        <div className="relative inline-flex items-center self-start sm:self-auto">
          <ListFilter className="w-4 h-4 text-gray-400 absolute left-3 pointer-events-none" />
          <select
            aria-label={`Filter by ${paramName}`}
            value={param}
            onChange={(e) => setQueryParam(paramName, e.target.value)}
            className="h-9 pl-9 pr-8 rounded-xl border border-gray-200 bg-gray-50/80 hover:bg-white text-xs sm:text-sm font-medium text-gray-800 appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
          >
            {tabs.map((tab) => (
              <option key={tab} value={tab}>
                {tab === "all"
                  ? `All ${startCase(paramName)}s`
                  : startCase(tab)}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 pointer-events-none" />
        </div>
      ) : (
        <div className="inline-flex items-center gap-1 bg-gray-100/90 p-1 rounded-xl overflow-x-auto self-start sm:self-auto max-w-full">
          {tabs.map((tab, index) => {
            const isActive = tab === param;
            return (
              <button
                key={index}
                type="button"
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all whitespace-nowrap cursor-pointer",
                  isActive
                    ? "bg-white text-gray-900 shadow-2xs font-semibold"
                    : "text-gray-600 hover:text-gray-900"
                )}
                onClick={() => {
                  setQueryParam(paramName, tab);
                }}
              >
                {startCase(tab)}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ListingTabs;

