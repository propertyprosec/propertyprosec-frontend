import React from "react";
import { cn } from "@/lib/utils";

interface Props {
  className?: string;
  title: string;
}

const TopHeading = (props: Props) => {
  return (
    <div className={cn("w-full", props.className)}>
      <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
        {props.title}
      </h1>
    </div>
  );
};

export default TopHeading;

