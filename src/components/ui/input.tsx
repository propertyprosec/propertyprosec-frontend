import * as React from "react";

import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          `h-10
          sm:h-11
          px-3.5
          w-full
          rounded-lg
          outline-none
          text-sm
          text-gray-900
          bg-white
          placeholder:text-gray-400
          border
          border-solid
          border-gray-300
          caret-primary
          transition-all
          duration-150
          disabled:bg-gray-100
          disabled:text-gray-500
          disabled:cursor-not-allowed
          hover:border-gray-400
          focus:border-primary
          focus:ring-2
          focus:ring-primary/15
          `,
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
