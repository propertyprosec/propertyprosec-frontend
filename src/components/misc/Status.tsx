import { cn } from "@/lib/utils";
import React from "react";

interface Props {
  status: "active" | "inactive" | "pending";
  text?: string;
}
const Status = ({ status, text }: Props) => {
  return (
    <span
      className={cn(
        "inline-flex items-center capitalize w-fit px-2.5 py-1 rounded-full text-xs font-medium border",
        {
          "bg-emerald-50 text-emerald-700 border-emerald-200": status === "active",
          "bg-gray-100 text-gray-700 border-gray-200": status === "inactive",
          "bg-amber-50 text-amber-700 border-amber-200": status === "pending",
        }
      )}
    >
      {text || status}
    </span>
  );
};

export default Status;
