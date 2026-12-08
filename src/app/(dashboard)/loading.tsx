import React from "react";

export default function DashboardLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <div className="h-7 w-48 bg-gray-200 rounded-lg mb-2.5" />
        <div className="h-4 w-72 bg-gray-100 rounded-md" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="bg-white rounded-xl border border-gray-200 p-5 space-y-3"
          >
            <div className="h-3.5 w-28 bg-gray-100 rounded" />
            <div className="h-7 w-20 bg-gray-200 rounded-md" />
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
        <div className="h-11 w-full bg-gray-100 rounded-xl" />
        <div className="space-y-3 pt-2">
          {[0, 1, 2, 3, 4].map((row) => (
            <div key={row} className="h-12 w-full bg-gray-50 rounded-lg" />
          ))}
        </div>
      </div>
    </div>
  );
}
