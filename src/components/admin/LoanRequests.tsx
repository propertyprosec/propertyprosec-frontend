"use client";

import React, { useMemo, useState } from "react";
import TableSearch from "../tables/TableSearch";
import LoanTable from "../loans/LoanTable";
import { ILoan, ILoanSummary } from "@/interface/loan";
import { useRouter } from "next/navigation";
import { Stat, StatsWrapper } from "../misc/Stat";
import { formatPrice } from "@/lib/payment";
import { ADMIN_LOAN_DETAIL_ROUTE } from "@/constants/routes";
import { ChevronDown, ListFilter } from "lucide-react";

interface Props {
  initialLoans?: ILoan[];
  loanStats: ILoanSummary;
  statistics?: {
    totalLoans: number;
    pendingLoans?: number;
    approvedLoans?: number;
    disbursedLoans?: number;
    overdueLoans?: number;
    activeLoans: number;
    completedLoans: number;
    rejectedLoans?: number;
  };
}

type FilterKey =
  | "all"
  | "pending"
  | "approved"
  | "disbursed"
  | "completed"
  | "rejected";

const FILTER_TABS: { label: string; value: FilterKey }[] = [
  { label: "All Applications", value: "all" },
  { label: "Pending Review", value: "pending" },
  { label: "Approved", value: "approved" },
  { label: "Disbursed / Active", value: "disbursed" },
  { label: "Completed", value: "completed" },
  { label: "Rejected", value: "rejected" },
];

const LoanRequests = (props: Props) => {
  const router = useRouter();
  const loans = useMemo(() => props.initialLoans ?? [], [props.initialLoans]);
  const [activeFilter, setActiveFilter] = useState<FilterKey>("all");

  const filteredLoans = useMemo(() => {
    switch (activeFilter) {
      case "pending":
        return loans.filter((loan) => loan.loanStatus === "pending");
      case "approved":
        return loans.filter((loan) => loan.loanStatus === "approved");
      case "disbursed":
        return loans.filter(
          (loan) =>
            loan.loanStatus === "disbursed" || loan.loanStatus === "overdue"
        );
      case "completed":
        return loans.filter((loan) => loan.loanStatus === "completed");
      case "rejected":
        return loans.filter((loan) => loan.loanStatus === "rejected");
      default:
        return loans;
    }
  }, [activeFilter, loans]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
          Loan Management
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Review loan applications, manage disbursements, and track repayments. Click a metric card or use the status filter to narrow results.
        </p>
      </div>

      <StatsWrapper>
        <Stat
          title="Total Loan Disbursed"
          value={formatPrice(props.loanStats?.disbursedLoans || 0)}
          subtitle="Click to view all requests"
          active={activeFilter === "all"}
          onClick={() => setActiveFilter("all")}
        />
        <Stat
          title="Total Repaid"
          value={formatPrice(props.loanStats?.totalRepaid || 0)}
          subtitle="Principal + interest collected"
        />
        <Stat
          title="Active / Disbursed"
          value={String(props.statistics?.activeLoans || 0)}
          subtitle="Click to filter active"
          active={activeFilter === "disbursed"}
          onClick={() => setActiveFilter("disbursed")}
        />
        <Stat
          title="Completed Loans"
          value={String(props.statistics?.completedLoans || 0)}
          subtitle="Click to filter completed"
          active={activeFilter === "completed"}
          onClick={() => setActiveFilter("completed")}
        />
      </StatsWrapper>

      <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-2xs">
        <TableSearch
          placeholder="Search by applicant name, email, or phone..."
          rightSlot={
            <div className="relative inline-flex items-center">
              <ListFilter className="w-4 h-4 text-gray-400 absolute left-3.5 pointer-events-none" />
              <select
                aria-label="Filter loans by status"
                value={activeFilter}
                onChange={(e) => setActiveFilter(e.target.value as FilterKey)}
                className="h-11 pl-9 pr-9 rounded-lg border border-gray-300 bg-white hover:border-gray-400 text-sm font-medium text-gray-800 appearance-none cursor-pointer shadow-2xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
              >
                {FILTER_TABS.map((tab) => (
                  <option key={tab.value} value={tab.value}>
                    {tab.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 pointer-events-none" />
            </div>
          }
        />

        <LoanTable
          loans={filteredLoans}
          activeFilter={activeFilter}
          onRowClick={(item) => {
            router.push(`${ADMIN_LOAN_DETAIL_ROUTE}/${item.id}`);
          }}
        />
      </div>
    </div>
  );
};

export default LoanRequests;

