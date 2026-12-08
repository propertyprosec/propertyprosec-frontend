import { cn } from "@/lib/utils";
import React from "react";

interface Props {
  title: string;
  className?: string;
}
const TitleWithHR = (props: Props) => {
  return (
    <div className="mb-6">
      <h2 className={cn("text-lg font-bold text-gray-900 tracking-tight text-left", props.className)}>
        {props.title}
      </h2>
      <hr className="mt-3 border-gray-200" />
    </div>
  );
};

export default TitleWithHR;
