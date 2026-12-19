"use client";

import React, { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { isNotAnEmptyArray } from "@/lib/general";
import EmptyState from "../misc/Empty";
import { cn } from "@/lib/utils";
import CustomPagination from "./CustomPagination";
import { useQueryString } from "@/hooks/useQueryString";
import { IMeta } from "@/interface/general";
import { startCase } from "lodash";
import { ListFilter } from "lucide-react";
import { SelectField } from "@/components/ui/select-field";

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
  renderItem?: (item: T, index: number) => React.ReactNode;
  renderTable?: () => React.ReactNode;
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
  renderTable,
  meta,
}: Props<T>) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { getQueryParam } = useQueryString();
  const [isPending, startTransition] = useTransition();

  const urlTab = getQueryParam(paramName) || tabs[0];
  const [optimisticTab, setOptimisticTab] = useState(urlTab);

  useEffect(() => {
    setOptimisticTab(urlTab);
  }, [urlTab]);

  const activeTab = isPending ? optimisticTab : urlTab;

  const buildTabUrl = (tab: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set(paramName, tab);
    params.delete("page");
    const qs = params.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };

  const handleTabChange = (tab: string) => {
    if (tab === activeTab) return;
    setOptimisticTab(tab);
    const targetUrl = buildTabUrl(tab);
    startTransition(() => {
      router.replace(targetUrl, { scroll: false });
    });
  };

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", page.toString());
    const qs = params.toString();
    startTransition(() => {
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  };

  useEffect(() => {
    if (tabs.length <= 1 || tabs.length > 8) return;
    const siblingTabs = tabs.filter((tab) => tab !== urlTab);
    siblingTabs.forEach((tab) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set(paramName, tab);
      params.delete("page");
      const qs = params.toString();
      router.prefetch(qs ? `${pathname}?${qs}` : pathname);
    });
  }, [tabs, urlTab, paramName, pathname, router, searchParams]);

  const showFilterControl = tabs.length > 1;
  const useDropdownFilter = tabs.length >= 6;

  return (
    <div className="space-y-6">
      {(title || subtitle || headerActions || showFilterControl) && (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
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
                <SelectField
                  aria-label={`Filter by ${paramName}`}
                  value={activeTab}
                  onChange={(e) => handleTabChange(e.target.value)}
                  leadingIcon={
                    <ListFilter className="w-4 h-4 text-gray-400 shrink-0" />
                  }
                  className="h-10 sm:h-10 w-auto min-w-[160px] rounded-xl border-gray-200 bg-gray-50/80 hover:bg-white text-xs sm:text-sm font-medium text-gray-800"
                >
                  {tabs.map((tab) => (
                    <option key={tab} value={tab}>
                      {tab === "all"
                        ? `All ${startCase(paramName)}s`
                        : startCase(tab)}
                    </option>
                  ))}
                </SelectField>
              ) : (
                <div className="inline-flex items-center gap-1 bg-gray-100 p-1 rounded-xl overflow-x-auto max-w-full">
                  {tabs.map((tab) => {
                    const isActive = tab === activeTab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => handleTabChange(tab)}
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

      <div className="bg-white border border-gray-200 rounded-xl p-5 sm:p-6 shadow-xs">
        {isPending ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 animate-pulse">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-gray-200 bg-white overflow-hidden"
              >
                <div className="h-52 w-full bg-gray-100" />
                <div className="p-4 space-y-3">
                  <div className="h-5 w-28 bg-gray-200 rounded" />
                  <div className="h-4 w-3/4 bg-gray-100 rounded" />
                  <div className="h-3.5 w-1/2 bg-gray-100 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : isNotAnEmptyArray(items) ? (
          renderTable ? (
            renderTable()
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {items?.map((item, index) => renderItem?.(item, index))}
            </div>
          )
        ) : (
          <EmptyState
            title={emptyStateTitle}
            message={emptyStateMessage}
            actionButton={emptyStateAction}
          />
        )}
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

