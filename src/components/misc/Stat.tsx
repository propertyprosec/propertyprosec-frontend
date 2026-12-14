import { cn } from "@/lib/utils";
import React from "react";

export const Stat = (props: {
  title: string;
  value: string;
  subtitle?: string;
  active?: boolean;
  onClick?: () => void;
  className?: string;
}) => {
  const isInteractive = Boolean(props.onClick);
  return (
    <article
      onClick={props.onClick}
      role={isInteractive ? "button" : undefined}
      tabIndex={isInteractive ? 0 : undefined}
      onKeyDown={
        isInteractive
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                props.onClick?.();
              }
            }
          : undefined
      }
      className={cn(
        "bg-white p-4 sm:p-5 flex flex-col justify-between min-w-[140px] transition-colors",
        props.active
          ? "bg-primary/[0.025] shadow-[inset_0_-2px_0_0_#0476B9]"
          : "",
        isInteractive && "cursor-pointer hover:bg-gray-50/80",
        props.className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-gray-500">
          {props.title}
        </p>
        {props.active && (
          <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
        )}
      </div>
      <div className="mt-2">
        <h2 className="text-2xl font-semibold tracking-tight text-gray-900 tabular-nums">
          {props.value}
        </h2>
        {props.subtitle && (
          <p className="text-xs text-gray-500 mt-1">{props.subtitle}</p>
        )}
      </div>
    </article>
  );
};

export const StatsWrapper = (props: {
  children: React.ReactNode;
  className?: string;
}) => {
  return (
    <div
      className={cn(
        "rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-flow-col lg:auto-cols-fr divide-y sm:divide-y-0 sm:divide-x divide-gray-100",
        props.className?.replace(/\bbg-primary\b/g, "")
      )}
    >
      {props.children}
    </div>
  );
};


