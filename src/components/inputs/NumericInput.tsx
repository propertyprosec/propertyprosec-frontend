"use client";

import React, { useEffect, useRef, useState } from "react";
import CustomInput from "./CustomInput";
import { Input } from "@/components/ui/input";

export interface NumericInputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "type" | "value" | "defaultValue" | "onChange" | "min" | "max"
  > {
  value: number;
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  integer?: boolean;
  fallbackValue?: number;
  label?: React.ReactNode;
  hideLabel?: boolean;
  wrapperClassName?: string;
  errorMessage?: string;
}

/**
 * Controlled numeric input that preserves an internal string draft while focused
 * so users can clear, type decimals, or edit digits without cursor/value snapping.
 */
const NumericInput = React.forwardRef<HTMLInputElement, NumericInputProps>(
  (
    {
      value,
      onValueChange,
      min,
      max,
      integer = false,
      fallbackValue,
      label,
      hideLabel,
      wrapperClassName,
      errorMessage,
      onFocus,
      onBlur,
      inputMode,
      ...props
    },
    ref
  ) => {
    const [draft, setDraft] = useState<string>(() =>
      Number.isFinite(value) ? String(value) : ""
    );
    const isFocusedRef = useRef(false);

    useEffect(() => {
      if (!isFocusedRef.current) {
        setDraft(Number.isFinite(value) ? String(value) : "");
      }
    }, [value]);

    const clamp = (num: number) => {
      let result = num;
      if (min !== undefined) result = Math.max(min, result);
      if (max !== undefined) result = Math.min(max, result);
      return result;
    };

    const defaultFallback = clamp(fallbackValue ?? min ?? 0);
    const allowNegative = min === undefined || min < 0;
    const validPattern = integer
      ? allowNegative
        ? /^-?\d*$/
        : /^\d*$/
      : allowNegative
        ? /^-?\d*\.?\d*$/
        : /^\d*\.?\d*$/;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value;
      if (!validPattern.test(raw)) return;

      setDraft(raw);

      if (raw === "" || raw === "-" || raw === "." || raw === "-.") {
        onValueChange(defaultFallback);
        return;
      }

      const parsed = integer ? parseInt(raw, 10) : Number(raw);
      if (!Number.isNaN(parsed)) {
        onValueChange(clamp(parsed));
      }
    };

    const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
      isFocusedRef.current = true;
      onFocus?.(e);
    };

    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      isFocusedRef.current = false;
      const trimmed = draft.trim();
      const parsed = integer ? parseInt(trimmed, 10) : Number(trimmed);
      const next =
        trimmed === "" ||
        trimmed === "-" ||
        trimmed === "." ||
        trimmed === "-." ||
        Number.isNaN(parsed)
          ? defaultFallback
          : clamp(parsed);

      setDraft(String(next));
      onValueChange(next);
      onBlur?.(e);
    };

    const resolvedInputMode = inputMode ?? (integer ? "numeric" : "decimal");

    if (label !== undefined) {
      return (
        <CustomInput
          {...props}
          ref={ref}
          type="text"
          inputMode={resolvedInputMode}
          value={draft}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          label={label}
          hideLabel={hideLabel}
          wrapperClassName={wrapperClassName}
          errorMessage={errorMessage}
        />
      );
    }

    return (
      <Input
        {...props}
        ref={ref}
        type="text"
        inputMode={resolvedInputMode}
        value={draft}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
      />
    );
  }
);

NumericInput.displayName = "NumericInput";

export default NumericInput;
