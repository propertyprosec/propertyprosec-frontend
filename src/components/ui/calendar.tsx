"use client";

import * as React from "react";
import { DateTime } from "luxon";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function parseDateValue(value?: string | Date | null): DateTime | null {
  if (!value) return null;
  if (value instanceof Date) {
    const dt = DateTime.fromJSDate(value);
    return dt.isValid ? dt.startOf("day") : null;
  }
  const iso = DateTime.fromISO(value);
  if (iso.isValid) return iso.startOf("day");
  const jsDate = new Date(value);
  if (!Number.isNaN(jsDate.getTime())) {
    return DateTime.fromJSDate(jsDate).startOf("day");
  }
  return null;
}

export interface CalendarProps {
  selected?: string | Date | null;
  onSelect: (isoDate: string) => void;
  minDate?: string | Date | null;
  maxDate?: string | Date | null;
  disabledDate?: (date: DateTime) => boolean;
  onClear?: () => void;
  className?: string;
}

export function Calendar({
  selected,
  onSelect,
  minDate,
  maxDate,
  disabledDate,
  onClear,
  className,
}: CalendarProps) {
  const selectedDt = React.useMemo(() => parseDateValue(selected), [selected]);
  const minDt = React.useMemo(() => parseDateValue(minDate), [minDate]);
  const maxDt = React.useMemo(() => parseDateValue(maxDate), [maxDate]);
  const today = React.useMemo(() => DateTime.now().startOf("day"), []);

  const [viewDate, setViewDate] = React.useState<DateTime>(() => {
    return (selectedDt || today).startOf("month");
  });
  const [mode, setMode] = React.useState<"days" | "months">("days");

  const selectedIso = selectedDt?.toISODate() ?? null;

  React.useEffect(() => {
    if (selectedIso) {
      setViewDate(DateTime.fromISO(selectedIso).startOf("month"));
    }
  }, [selectedIso]);

  const isDateDisabled = React.useCallback(
    (day: DateTime) => {
      if (minDt && day < minDt) return true;
      if (maxDt && day > maxDt) return true;
      if (disabledDate && disabledDate(day)) return true;
      return false;
    },
    [minDt, maxDt, disabledDate]
  );

  const daysGrid = React.useMemo(() => {
    const startOfMonth = viewDate.startOf("month");
    // luxon weekday: 1=Mon ... 7=Sun; Sunday-first offset = weekday % 7
    const startOffset = startOfMonth.weekday % 7;
    const gridStart = startOfMonth.minus({ days: startOffset });
    return Array.from({ length: 42 }, (_, idx) => gridStart.plus({ days: idx }));
  }, [viewDate]);

  const handlePrev = () => {
    setViewDate((prev) =>
      mode === "days" ? prev.minus({ months: 1 }) : prev.minus({ years: 1 })
    );
  };

  const handleNext = () => {
    setViewDate((prev) =>
      mode === "days" ? prev.plus({ months: 1 }) : prev.plus({ years: 1 })
    );
  };

  const isTodayDisabled = isDateDisabled(today);

  return (
    <div
      className={cn(
        "w-[280px] rounded-xl border border-gray-200 bg-white p-3 shadow-lg select-none",
        className
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-2.5">
        <button
          type="button"
          onClick={handlePrev}
          aria-label={mode === "days" ? "Previous month" : "Previous year"}
          className="h-7 w-7 inline-flex items-center justify-center rounded-md border border-gray-200 text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() =>
            setMode((prev) => (prev === "days" ? "months" : "days"))
          }
          className="px-2 py-1 rounded-md text-xs sm:text-sm font-semibold text-gray-900 hover:bg-gray-100 transition-colors cursor-pointer"
        >
          {mode === "days"
            ? viewDate.toFormat("LLLL yyyy")
            : viewDate.toFormat("yyyy")}
        </button>

        <button
          type="button"
          onClick={handleNext}
          aria-label={mode === "days" ? "Next month" : "Next year"}
          className="h-7 w-7 inline-flex items-center justify-center rounded-md border border-gray-200 text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {mode === "months" ? (
        <div className="grid grid-cols-3 gap-1.5 py-2">
          {MONTHS.map((label, idx) => {
            const monthNum = idx + 1;
            const isCurrentViewMonth = viewDate.month === monthNum;
            return (
              <button
                key={label}
                type="button"
                onClick={() => {
                  setViewDate((prev) => prev.set({ month: monthNum }));
                  setMode("days");
                }}
                className={cn(
                  "h-9 rounded-lg text-xs font-medium transition-colors cursor-pointer",
                  isCurrentViewMonth
                    ? "bg-primary text-white"
                    : "text-gray-700 hover:bg-gray-100"
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      ) : (
        <>
          {/* Weekday headers */}
          <div className="grid grid-cols-7 mb-1">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="h-7 flex items-center justify-center text-[11px] font-medium text-gray-400"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Days grid */}
          <div className="grid grid-cols-7 gap-0.5">
            {daysGrid.map((day) => {
              const iso = day.toISODate() || "";
              const isOutsideMonth = day.month !== viewDate.month;
              const isSelected = Boolean(
                selectedDt && day.hasSame(selectedDt, "day")
              );
              const isToday = day.hasSame(today, "day");
              const disabled = isDateDisabled(day);

              return (
                <button
                  key={iso}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelect(iso)}
                  aria-label={day.toFormat("dd LLLL yyyy")}
                  aria-pressed={isSelected}
                  className={cn(
                    "h-8 w-full rounded-md text-xs font-medium transition-colors flex items-center justify-center tabular-nums",
                    disabled
                      ? "text-gray-300 cursor-not-allowed"
                      : "cursor-pointer",
                    !disabled && !isSelected && "hover:bg-gray-100",
                    isOutsideMonth && !isSelected && !disabled && "text-gray-400",
                    !isOutsideMonth && !isSelected && !disabled && "text-gray-800",
                    isToday &&
                      !isSelected &&
                      "ring-1 ring-primary/40 font-semibold text-primary",
                    isSelected && "bg-primary text-white font-semibold hover:bg-primary"
                  )}
                >
                  {day.day}
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Footer shortcuts */}
      <div className="mt-2.5 pt-2 border-t border-gray-100 flex items-center justify-between text-xs">
        <button
          type="button"
          disabled={isTodayDisabled}
          onClick={() => {
            const todayIso = today.toISODate();
            if (todayIso) {
              setViewDate(today.startOf("month"));
              onSelect(todayIso);
            }
          }}
          className={cn(
            "px-2 py-1 rounded font-medium transition-colors",
            isTodayDisabled
              ? "text-gray-300 cursor-not-allowed"
              : "text-primary hover:bg-primary/10 cursor-pointer"
          )}
        >
          Today
        </button>

        {onClear && (
          <button
            type="button"
            onClick={onClear}
            className="px-2 py-1 rounded font-medium text-gray-500 hover:bg-gray-100 hover:text-gray-800 transition-colors cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
