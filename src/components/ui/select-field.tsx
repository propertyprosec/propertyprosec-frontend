"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Radix Select does not allow an empty-string item value, so map "" to a sentinel.
const EMPTY = "__empty__";

type OptionEl = React.ReactElement<{
  value?: string | number;
  disabled?: boolean;
  children?: React.ReactNode;
}>;

function collectOptions(children: React.ReactNode): OptionEl[] {
  const result: OptionEl[] = [];
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    const el = child as OptionEl;
    if (el.type === React.Fragment) {
      result.push(...collectOptions(el.props.children));
    } else if (el.type === "option") {
      result.push(el);
    }
  });
  return result;
}

interface SelectFieldProps {
  value?: string;
  onChange?: (e: { target: { value: string } }) => void;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
  required?: boolean;
  id?: string;
  name?: string;
  placeholder?: string;
  leadingIcon?: React.ReactNode;
  "aria-label"?: string;
}

/**
 * Drop-in replacement for a native `<select>` that renders the app's shared
 * Radix Select (consistent caret position and styling). Accepts `<option>` children
 * and an `onChange` that receives `e.target.value`.
 */
export function SelectField({
  value,
  onChange,
  children,
  className,
  disabled,
  required,
  id,
  name,
  placeholder,
  leadingIcon,
  ...rest
}: SelectFieldProps) {
  const options = collectOptions(children);
  const toRadix = (v: unknown) => (v === "" || v == null ? EMPTY : String(v));

  return (
    <Select
      value={toRadix(value)}
      onValueChange={(v) =>
        onChange?.({ target: { value: v === EMPTY ? "" : v } })
      }
      disabled={disabled}
      required={required}
      name={name}
    >
      <SelectTrigger
        id={id}
        aria-label={rest["aria-label"]}
        className={cn(
          // match the shared <Input /> sizing & look
          "h-10 sm:h-11 min-h-0 sm:min-h-0 px-3.5 py-0 rounded-lg text-sm text-gray-900 border-gray-300 hover:border-gray-400 focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all duration-150 cursor-pointer",
          className
        )}
      >
        <span className="flex items-center gap-2 min-w-0 truncate">
          {leadingIcon}
          <SelectValue placeholder={placeholder} />
        </span>
      </SelectTrigger>
      <SelectContent>
        {options.map((opt, i) => (
          <SelectItem
            key={`${String(opt.props.value)}-${i}`}
            value={toRadix(opt.props.value ?? opt.props.children)}
            disabled={opt.props.disabled}
            className="cursor-pointer"
          >
            {opt.props.children}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
