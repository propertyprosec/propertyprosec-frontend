"use client";

import React, { useState, useEffect, useMemo } from "react";
import TableSearch from "../tables/TableSearch";
import CustomTable from "../tables/CustomTable";
import { formatDate } from "@/lib/date";
import { useRouter, useSearchParams } from "next/navigation";
import { Stat, StatsWrapper } from "../misc/Stat";
import { cn } from "@/lib/utils";
import { InspectionPaymentDetail } from "@/services/inspection.service";
import { useLocalSearchParams } from "@/hooks/useLocalSearchParams";
import { formatPrice } from "@/lib/payment";
import { ADMIN_INSPECTIONS_ROUTE } from "@/constants/routes";
import { ChevronDown, ListFilter } from "lucide-react";

interface Props {
  initialInspectionPayments?: InspectionPaymentDetail[];
  totalInspections: number;
  completedInspections: number;
  approvedInspections: number;
}

const FILTER_OPTIONS = [
  { label: "All Statuses", value: "" },
  { label: "Pending Only", value: "pending" },
  { label: "Completed Only", value: "completed" },
];

const InspectionPaymentsList = (props: Props) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(
    searchParams.get("search") || ""
  );
  const [activeTab, setActiveTab] = useState(searchParams.get("status") || "");
  const { setSearchParams } = useLocalSearchParams();

  const handleSearch = (value: string) => {
    setSearchTerm(value);
  };

  useEffect(() => {
    const searchParam = searchParams.get("search") || "";
    if (searchParam !== searchTerm) {
      setSearchTerm(searchParam);
    }
  }, [searchParams, searchTerm]);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setSearchParams("status", tab);
  };

  const pendingInspections = Math.max(
    0,
    (props.totalInspections || 0) - (props.completedInspections || 0)
  );

  const tableData = useMemo(
    () =>
      props.initialInspectionPayments?.map((payment) => {
        const isCompleted = payment.inspectionStatus === "COMPLETED";
        return {
          id: payment.id,
          user: payment.user?.fullName || payment.name || "-",
          email: payment.user?.email || payment.email || "-",
          phone: payment.user?.phoneNumber || payment.phoneNumber || "-",
          property: payment.property?.title || "-",
          address: payment.property?.address || "-",
          amount: formatPrice(payment.inspectionAmount),
          createdAt: formatDate(payment.createdAt),
          inspectionStatus: (
            <span
              className={cn(
                "inline-flex items-center capitalize px-2.5 py-1 rounded-full text-xs font-medium",
                isCompleted
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-amber-50 text-amber-700 border border-amber-200"
              )}
            >
              {payment.status?.toLowerCase() || "pending"}
            </span>
          ),
        };
      }) || [],
    [props.initialInspectionPayments]
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
          Property Inspections
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Click any metric card to filter by status, or search scheduled property inspection bookings below.
        </p>
      </div>

      {/* Interactive Metrics (Click to Filter) */}
      <StatsWrapper>
        <Stat
          title="All Inspections"
          value={String(props.totalInspections || 0)}
          subtitle="Click to view all"
          active={activeTab === ""}
          onClick={() => handleTabChange("")}
        />
        <Stat
          title="Pending Inspections"
          value={String(pendingInspections)}
          subtitle="Awaiting completion"
          active={activeTab === "pending"}
          onClick={() => handleTabChange("pending")}
        />
        <Stat
          title="Completed Inspections"
          value={String(props.completedInspections || 0)}
          subtitle="Confirmed visits"
          active={activeTab === "completed"}
          onClick={() => handleTabChange("completed")}
        />
        <Stat
          title="Approved Inspections"
          value={String(props.approvedInspections || 0)}
          subtitle="Verified records"
        />
      </StatsWrapper>

      {/* Search, Inline Status Select & Table Card */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-2xs">
        <TableSearch
          placeholder="Search by user, property, or email..."
          onSearch={handleSearch}
          rightSlot={
            <div className="relative inline-flex items-center">
              <ListFilter className="w-4 h-4 text-gray-400 absolute left-3.5 pointer-events-none" />
              <select
                aria-label="Filter inspections by status"
                value={activeTab}
                onChange={(e) => handleTabChange(e.target.value)}
                className="h-11 pl-9 pr-9 rounded-lg border border-gray-300 bg-white hover:border-gray-400 text-sm font-medium text-gray-800 appearance-none cursor-pointer shadow-2xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
              >
                {FILTER_OPTIONS.map((opt) => (
                  <option key={opt.label} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 pointer-events-none" />
            </div>
          }
        />

        <CustomTable
          tableData={tableData}
          hiddenColumns={["id"]}
          isClickable
          emptyTableTitle="No property inspections yet"
          emptyTableDescription="Scheduled property inspections and payment records will appear here."
          onRowClick={(item) => {
            router.push(`${ADMIN_INSPECTIONS_ROUTE}/${item.id}`);
          }}
        />
      </div>
    </div>
  );
};

export default InspectionPaymentsList;


