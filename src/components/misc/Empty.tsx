import React from "react";
import { FolderOpen } from "lucide-react";

interface Props {
  title?: string;
  message?: string;
  className?: string;
  actionButton?: React.ReactNode;
}

const EmptyState: React.FC<Props> = ({
  title = "No data available",
  message = "There is nothing to display at the moment.",
  className = "",
  actionButton,
}) => {
  return (
    <div
      className={`col-span-full flex flex-col items-center justify-center py-14 px-6 bg-gray-50/70 border border-dashed border-gray-200 rounded-xl text-center ${className}`}
    >
      <div className="w-12 h-12 rounded-full bg-white border border-gray-200 flex items-center justify-center mb-4 shadow-sm">
        <FolderOpen className="w-5 h-5 text-gray-400" />
      </div>
      <h3 className="text-base font-semibold text-gray-900 mb-1">{title}</h3>
      <p className="text-sm text-gray-500 max-w-sm mb-5">{message}</p>
      {actionButton && <div>{actionButton}</div>}
    </div>
  );
};

export default EmptyState;
