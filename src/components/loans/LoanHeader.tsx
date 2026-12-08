"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";
import CustomButton from "../buttons/CustomButton";
import {
  DASHBOARD_LOAN_ROUTE,
  DASHBOARD_TAKE_LOAN_ROUTE,
} from "@/constants/routes";
import { Eye, Plus } from "lucide-react";
import { useUser } from "@/hooks/useUser";
import { USER_ROLE } from "@/constants/user";
import { ILoan } from "@/interface/loan";

interface Props {
  onFilterChange?: (filter: string) => void;
  activeFilter?: string;
  activeLoan?: ILoan;
}

const FILTERS = [
  { key: "all", label: "All Loans" },
  { key: "pending", label: "Loan Requests" },
  { key: "approved", label: "Active Loans" },
  { key: "disbursed", label: "Disbursed" },
  { key: "overdue", label: "Overdue" },
];

const LoanHeader = ({
  onFilterChange,
  activeFilter = "all",
  activeLoan,
}: Props) => {
  const [selectedFilter, setSelectedFilter] = useState(activeFilter);
  const { user } = useUser();
  const isAdmin = user?.role === USER_ROLE.ADMIN;

  const handleFilterClick = (filter: string) => {
    setSelectedFilter(filter);
    onFilterChange?.(filter);
  };

  return (
    <div className="flex flex-col gap-4 bg-white rounded-xl border border-gray-200 p-5 sm:px-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-gray-900 text-xl sm:text-2xl font-bold tracking-tight">
            Loans
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Track your loan applications, active facilities, and repayment schedules
          </p>
        </div>

        {!isAdmin &&
          (activeLoan ? (
            <CustomButton
              as="link"
              href={`${DASHBOARD_LOAN_ROUTE}/${activeLoan.id}`}
              variant="tertiary"
              linkClassName="w-auto inline-flex items-center gap-1.5 px-4 py-2 text-sm shrink-0"
            >
              <Eye className="w-4 h-4" />
              <span>View Active Loan</span>
            </CustomButton>
          ) : (
            <CustomButton
              as="link"
              href={DASHBOARD_TAKE_LOAN_ROUTE}
              variant="primary"
              linkClassName="w-auto inline-flex items-center gap-1.5 px-4 py-2 text-sm shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Apply for Loan</span>
            </CustomButton>
          ))}
      </div>

      <div className="inline-flex flex-wrap items-center gap-1 bg-gray-100 p-1 rounded-xl w-fit">
        {FILTERS.map((item) => {
          const isSelected = selectedFilter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleFilterClick(item.key)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-all",
                isSelected
                  ? "bg-white text-gray-900 shadow-sm font-semibold"
                  : "text-gray-600 hover:text-gray-900"
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default LoanHeader;
