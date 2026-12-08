"use client";

import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@radix-ui/react-label";
import { EyeIcon, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";
import ErrorMessage from "../misc/ErrorMessage";

interface Props extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  wrapperClassName?: string;
  hideLabel?: boolean;
  errorMessage?: string;
}

const PasswordInput = React.forwardRef<HTMLInputElement, Props>(
  (
    { wrapperClassName, errorMessage, hideLabel, label, id, className, ...props },
    ref
  ) => {
    const [showPassword, setShowPassword] = useState(false);
    const [isFocused, setIsFocused] = useState(false);

    return (
      <article className={cn("text-gray-800", wrapperClassName)}>
        <Label
          htmlFor={id}
          className={cn(
            "mb-1.5 block font-medium text-xs md:text-sm text-gray-700",
            {
              hidden: hideLabel,
            }
          )}
        >
          {label}
        </Label>

        <div className="relative">
          <Input
            id={id}
            ref={ref}
            className={cn("hide-password-toggle pr-10", className)}
            type={showPassword ? "text" : "password"}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            {...props}
          />

          <button
            type="button"
            className={cn(
              "absolute right-3 top-1/2 -translate-y-1/2 h-4.5 w-4.5 flex items-center justify-center",
              "text-gray-400 hover:text-gray-700 focus:outline-none transition-colors duration-200",
              isFocused ? "text-gray-600" : "text-gray-400"
            )}
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            tabIndex={-1}
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <EyeIcon className="h-4 w-4" />
            )}
          </button>
        </div>

        {errorMessage && <ErrorMessage errorMessage={errorMessage} />}

        {/* hides browsers password toggles */}
        <style>
          {`
          .hide-password-toggle::-ms-reveal,
          .hide-password-toggle::-ms-clear {
            visibility: hidden;
            pointer-events: none;
            display: none;
          }
        `}
        </style>
      </article>
    );
  }
);

PasswordInput.displayName = "PasswordInput";

export default PasswordInput;
