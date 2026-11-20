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
        "bg-white rounded-xl border p-5 shadow-2xs flex flex-col justify-between min-w-[160px] flex-1 transition-all",
        props.active
          ? "border-primary ring-2 ring-primary/15 bg-primary/[0.02]"
          : "border-gray-200",
        isInteractive &&
          "cursor-pointer hover:border-gray-300 hover:shadow-xs"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs uppercase tracking-wider text-gray-500 font-semibold">
          {props.title}
        </p>
        {props.active && (
          <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
        )}
      </div>
      <div className="mt-2">
        <h2 className="text-2xl font-bold tracking-tight text-gray-900">
          {props.value}
        </h2>
        {props.subtitle && (
          <p className="text-[11px] text-gray-400 mt-0.5">{props.subtitle}</p>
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
        "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4",
        props.className?.replace(/\bbg-primary\b/g, "")
      )}
    >
      {props.children}
    </div>
  );
};


