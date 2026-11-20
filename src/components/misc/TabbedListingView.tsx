import React from "react";
import { isNotAnEmptyArray } from "@/lib/general";
import EmptyState from "../misc/Empty";
import { cn } from "@/lib/utils";
import CustomPagination from "./CustomPagination";
import { useQueryString } from "@/hooks/useQueryString";
import { IMeta } from "@/interface/general";
import { startCase } from "lodash";
import { ChevronDown, ListFilter } from "lucide-react";

interface Props<T> {
  items: T[];
  title: string;
  subtitle?: string;
  headerActions?: React.ReactNode;
  tabs: string[];
  tabDescription: string;
  emptyStateTitle?: string;
  emptyStateMessage: string;
  emptyStateAction?: React.ReactNode;
  renderItem: (item: T, index: number) => React.ReactNode;
  titleStyle?: "solid" | "outline";
  titleClassName?: string;
  paramName?: string;
  meta?: IMeta;
}

const TabbedListingView = <T,>({
  items,
  title,
  subtitle,
  headerActions,
  tabs,
  tabDescription,
  emptyStateTitle = "No listings found",
  emptyStateMessage,
  emptyStateAction,
  paramName = "status",
  renderItem,
  meta,
}: Props<T>) => {
  const { getQueryParam, setQueryParam } = useQueryString();
  const activeTab = getQueryParam(paramName) || tabs[0];

  const handlePageChange = (page: number) => {
    setQueryParam("page", page.toString());
  };

  const showFilterControl = tabs.length > 1;
  const useDropdownFilter = tabs.length >= 6;

  return (
    <div className="space-y-6">
      {(title || subtitle || headerActions || showFilterControl) && (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-gray-200 shadow-2xs">
          <div>
            {title && (
              <h1 className="font-bold text-xl sm:text-2xl text-gray-900 tracking-tight">
                {title}
              </h1>
            )}
            {(subtitle || tabDescription) && (
              <p className="text-xs sm:text-sm text-gray-500 mt-1">
                {subtitle || tabDescription}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {showFilterControl &&
              (useDropdownFilter ? (
                <div className="relative inline-flex items-center">
                  <ListFilter className="w-4 h-4 text-gray-400 absolute left-3 pointer-events-none" />
                  <select
                    aria-label={`Filter by ${paramName}`}
                    value={activeTab}
                    onChange={(e) => setQueryParam(paramName, e.target.value)}
                    className="h-10 pl-9 pr-8 rounded-xl border border-gray-200 bg-gray-50/80 hover:bg-white text-xs sm:text-sm font-medium text-gray-800 appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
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
                <div className="inline-flex items-center gap-1 bg-gray-100 p-1 rounded-xl overflow-x-auto max-w-full">
                  {tabs.map((tab) => {
                    const isActive = tab === activeTab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setQueryParam(paramName, tab)}
                        className={cn(
                          "px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all whitespace-nowrap cursor-pointer",
                          isActive
                            ? "bg-white text-gray-900 shadow-2xs font-semibold"
                            : "text-gray-600 hover:text-gray-900"
                        )}
                      >
                        {startCase(tab)}
                      </button>
                    );
                  })}
                </div>
              ))}

            {headerActions && (
              <div className="flex flex-wrap items-center gap-2.5">
                {headerActions}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-2xs">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {isNotAnEmptyArray(items) ? (
            items?.map((item, index) => renderItem(item, index))
          ) : (
            <EmptyState
              title={emptyStateTitle}
              message={emptyStateMessage}
              actionButton={emptyStateAction}
            />
          )}
        </div>
        {meta && meta.lastPage > 1 && (
          <div className="mt-8">
            <CustomPagination
              currentPage={meta.currentPage}
              totalPages={meta.lastPage}
              onPageChange={handlePageChange}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default TabbedListingView;

