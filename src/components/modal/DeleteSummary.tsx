import React from "react";

interface Props {
  itemName: string;
  details?: string[];
  consequences: string[];
}

const DeleteSummary = ({ itemName, details, consequences }: Props) => {
  const visibleDetails = (details || []).filter(Boolean);

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
        <p className="text-sm font-medium text-gray-900 break-words">
          {itemName}
        </p>
        {visibleDetails.length > 0 && (
          <p className="mt-0.5 text-xs text-gray-500 break-words">
            {visibleDetails.join(" · ")}
          </p>
        )}
      </div>

      <div>
        <p className="mb-1.5 text-sm font-medium text-gray-900">
          If you continue
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm text-gray-600">
          {consequences.map((item) => (
            <li key={item}>{item}</li>
          ))}
          <li>This cannot be undone.</li>
        </ul>
      </div>
    </div>
  );
};

export default DeleteSummary;
