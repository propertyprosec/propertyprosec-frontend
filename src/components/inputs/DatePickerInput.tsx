"use client";

import * as React from "react";
import { Calendar as CalendarIcon, X } from "lucide-react";
import { Label } from "@radix-ui/react-label";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/date";
import { Calendar } from "@/components/ui/calendar";
import ErrorMessage from "../misc/ErrorMessage";

export interface DatePickerInputProps {
  label?: React.ReactNode;
  hideLabel?: boolean;
  name?: string;
  id?: string;
  value?: string;
  placeholder?: string;
  disabled?: boolean;
  minDate?: string | Date | null;
  maxDate?: string | Date | null;
  wrapperClassName?: string;
  className?: string;
  errorMessage?: string;
  clearable?: boolean;
  onValueChange?: (isoDate: string) => void;
  onChange?: (e: { target: { name?: string; value: string } }) => void;
  onBlur?: () => void;
}

const DatePickerInput = React.forwardRef<HTMLButtonElement, DatePickerInputProps>(
  (
    {
      label,
      hideLabel,
      name,
      id,
      value = "",
      placeholder = "Select date",
      disabled = false,
      minDate,
      maxDate,
      wrapperClassName,
      className,
      errorMessage,
      clearable = true,
      onValueChange,
      onChange,
      onBlur,
    },
    ref
  ) => {
    const [open, setOpen] = React.useState(false);
    const [openUpward, setOpenUpward] = React.useState(false);
    const containerRef = React.useRef<HTMLDivElement>(null);

    const emitChange = React.useCallback(
      (nextValue: string) => {
        onValueChange?.(nextValue);
        onChange?.({ target: { name, value: nextValue } });
      },
      [name, onChange, onValueChange]
    );

    const handleToggle = () => {
      if (disabled) return;
      if (!open && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        setOpenUpward(spaceBelow < 340 && spaceAbove > spaceBelow);
      }
      setOpen((prev) => !prev);
    };

    React.useEffect(() => {
      if (!open) return;

      const handleOutsideClick = (event: MouseEvent) => {
        if (
          containerRef.current &&
          !containerRef.current.contains(event.target as Node)
        ) {
          setOpen(false);
          onBlur?.();
        }
      };

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          setOpen(false);
          onBlur?.();
        }
      };

      document.addEventListener("mousedown", handleOutsideClick);
      document.addEventListener("keydown", handleKeyDown);
      return () => {
        document.removeEventListener("mousedown", handleOutsideClick);
        document.removeEventListener("keydown", handleKeyDown);
      };
    }, [open, onBlur]);

    const displayValue = React.useMemo(() => {
      if (!value) return "";
      return formatDate(value, { outputFormat: "dd LLL yyyy" }) || value;
    }, [value]);

    return (
      <article className={cn("text-gray-800", wrapperClassName)}>
        {label !== undefined && (
          <Label
            htmlFor={id}
            className={cn(
              "mb-1.5 block font-medium text-xs md:text-sm text-gray-700",
              { hidden: hideLabel }
            )}
          >
            {label}
          </Label>
        )}

        <div ref={containerRef} className="relative w-full">
          <button
            ref={ref}
            id={id}
            type="button"
            disabled={disabled}
            aria-expanded={open}
            aria-haspopup="dialog"
            onClick={handleToggle}
            className={cn(
              "flex h-10 sm:h-11 w-full items-center justify-between gap-2 rounded-lg border border-gray-300 bg-white px-3.5 text-sm text-left transition-all duration-150 outline-none",
              "hover:border-gray-400 focus:border-primary focus:ring-2 focus:ring-primary/15",
              "disabled:bg-gray-100 disabled:text-gray-500 disabled:cursor-not-allowed",
              !disabled && "cursor-pointer",
              open && "border-primary ring-2 ring-primary/15",
              className
            )}
          >
            <span className="flex items-center gap-2 min-w-0 truncate">
              <CalendarIcon className="h-4 w-4 text-gray-400 shrink-0" />
              <span
                className={cn(
                  "truncate",
                  displayValue ? "text-gray-900" : "text-gray-400"
                )}
              >
                {displayValue || placeholder}
              </span>
            </span>

            {clearable && value && !disabled && (
              <span
                role="button"
                tabIndex={-1}
                aria-label="Clear date"
                onClick={(e) => {
                  e.stopPropagation();
                  emitChange("");
                }}
                className="p-0.5 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-100 shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </span>
            )}
          </button>

          {open && (
            <div
              role="dialog"
              aria-label="Choose date"
              className={cn(
                "absolute left-0 z-50",
                openUpward ? "bottom-full mb-1.5" : "top-full mt-1.5"
              )}
            >
              <Calendar
                selected={value}
                minDate={minDate}
                maxDate={maxDate}
                onSelect={(iso) => {
                  emitChange(iso);
                  setOpen(false);
                  onBlur?.();
                }}
                onClear={
                  clearable
                    ? () => {
                        emitChange("");
                        setOpen(false);
                        onBlur?.();
                      }
                    : undefined
                }
              />
            </div>
          )}
        </div>

        {errorMessage && <ErrorMessage errorMessage={errorMessage} />}
      </article>
    );
  }
);

DatePickerInput.displayName = "DatePickerInput";

export default DatePickerInput;
