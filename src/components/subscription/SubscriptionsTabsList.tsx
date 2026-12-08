"use client";

import React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

interface Props {
  isActiveTab: string;
  durations?: number[];
}

const SubscriptionsTabsList = (props: Props) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const durations =
    props.durations && props.durations.length > 0
      ? props.durations
      : [1, 3, 6];

  const activeTab =
    searchParams.get("tab") || props.isActiveTab || String(durations[0] || 1);

  const handleTabChange = (tab: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", tab);
    router.push(`${pathname}?${params.toString()}`);
  };

  const variant = {
    active:
      "border-primary bg-primary text-white border-solid hover:bg-blue400 active:bg-blue400 disabled:bg-blue200 disabled:border-blue200 border",
    inactive:
      "border border-primary border-solid text-primary bg-white hover:bg-blue400 hover:text-white active:bg-blue400 disabled:bg-blue200 disabled:border-blue200",
    constant: "h-10 px-2 sm:px-4 py-2 cursor-pointer whitespace-nowrap",
  };

  const isActiveTab = (tab: string) =>
    tab === activeTab ? variant.active : variant.inactive;

  return (
    <div className="flex justify-center w-full max-w-xl mx-auto">
      {durations.map((months, idx) => {
        const key = String(months);
        const rounded =
          durations.length === 1
            ? "rounded-[0.3125rem]"
            : idx === 0
              ? "rounded-l-[0.3125rem]"
              : idx === durations.length - 1
                ? "rounded-r-[0.3125rem]"
                : "";
        return (
          <div
            key={key}
            className={`${isActiveTab(key)} ${variant.constant} ${rounded} text-xs sm:text-base flex-1 text-center`}
            onClick={() => handleTabChange(key)}
            role="button"
          >
            {months === 1 ? "1 month" : `${months} months`}
          </div>
        );
      })}
    </div>
  );
};

export default SubscriptionsTabsList;
