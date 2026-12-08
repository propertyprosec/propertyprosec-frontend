import React from "react";
import { Inbox } from "lucide-react";

interface Props {
  title?: string;
  description?: string;
}

const EmptyTable = (props: Props) => {
  return (
    <div className="w-full rounded-xl border border-dashed border-gray-200 bg-gray-50/50 px-6 py-12 text-center flex flex-col items-center justify-center">
      <div className="w-12 h-12 rounded-full bg-white border border-gray-200 shadow-2xs flex items-center justify-center mb-3.5 text-gray-400">
        <Inbox className="w-5 h-5" />
      </div>
      <h3 className="text-sm font-semibold text-gray-900">
        {props.title || "No records found"}
      </h3>
      <p className="mt-1 text-xs sm:text-sm text-gray-500 max-w-sm">
        {props.description || "Records matching your filter or search criteria will appear here."}
      </p>
    </div>
  );
};

export default EmptyTable;

