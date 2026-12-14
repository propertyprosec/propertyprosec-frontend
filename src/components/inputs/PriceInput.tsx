"use client";

import React from "react";
import { NumericFormat, NumericFormatProps } from "react-number-format";
import CustomInput from "./CustomInput";
import { Input } from "@/components/ui/input";

export interface PriceInputProps
  extends Omit<NumericFormatProps, "customInput" | "onValueChange"> {
  label?: React.ReactNode;
  hideLabel?: boolean;
  wrapperClassName?: string;
  errorMessage?: string;
  onValueChange?: (rawValue: string) => void;
}

const PriceInput = React.forwardRef<HTMLInputElement, PriceInputProps>(
  (
    {
      label,
      hideLabel,
      wrapperClassName,
      errorMessage,
      onValueChange,
      prefix = "₦",
      thousandSeparator = true,
      allowNegative = false,
      inputMode = "decimal",
      ...props
    },
    ref
  ) => {
    const handleValueChange: NumericFormatProps["onValueChange"] = (
      values
    ) => {
      onValueChange?.(values.value);
    };

    if (label !== undefined) {
      return (
        <NumericFormat
          {...props}
          getInputRef={ref}
          prefix={prefix}
          thousandSeparator={thousandSeparator}
          allowNegative={allowNegative}
          inputMode={inputMode}
          onValueChange={handleValueChange}
          customInput={CustomInput}
          label={label}
          hideLabel={hideLabel}
          wrapperClassName={wrapperClassName}
          errorMessage={errorMessage}
        />
      );
    }

    return (
      <NumericFormat
        {...props}
        getInputRef={ref}
        prefix={prefix}
        thousandSeparator={thousandSeparator}
        allowNegative={allowNegative}
        inputMode={inputMode}
        onValueChange={handleValueChange}
        customInput={Input}
      />
    );
  }
);

PriceInput.displayName = "PriceInput";

export default PriceInput;
