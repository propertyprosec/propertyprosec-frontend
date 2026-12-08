import React from "react";
import CustomButton from "../buttons/CustomButton";
import { cn } from "@/lib/utils";
import { ArrowUpRight } from "lucide-react";

interface Props {
  title: string;
  description: string;
  linkText: string;
  link: string;
  className?: string;
}
const ServicesCard = (props: Props) => {
  return (
    <article
      className={cn(
        "rounded-xl border border-gray-200 bg-white p-6 shadow-sm hover:border-gray-300 hover:shadow-md transition-all duration-200 flex flex-col justify-between gap-6",
        props.className
      )}
    >
      <div className="space-y-3">
        <h3 className="font-semibold text-gray-900 text-lg tracking-tight">
          {props.title}
        </h3>
        <p className="text-sm leading-relaxed text-gray-600">
          {props.description}
        </p>
      </div>
      <CustomButton
        href={props.link}
        as="link"
        variant="outline"
        linkClassName="w-full inline-flex items-center justify-center gap-1.5 font-medium hover:bg-primary hover:text-white hover:border-primary transition-colors"
      >
        <span>{props.linkText}</span>
        <ArrowUpRight className="w-4 h-4" />
      </CustomButton>
    </article>
  );
};

export default ServicesCard;
