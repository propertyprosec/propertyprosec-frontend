import React from "react";
import { Stat, StatsWrapper } from "../misc/Stat";
import { formatPrice } from "@/lib/payment";
import { ILoan } from "@/interface/loan";

interface ILoanStats {
  totalLoans: number;
  totalAmount: number;
  approvedAmount: number;
  disbursedAmount?: number;
  overdueAmount?: number;
  completedAmount?: number;
  pendingAmount: number;
  rejectedAmount: number;
  activeLoanRepaidAmount?: number;
  repaidLoan?: {
    totalRepayments: number;
    totalRepaidAmount: number;
    totalPrincipalRepaid: number;
    totalInterestRepaid: number;
    averageRepaymentAmount: number;
  };
}

interface Props {
  stats?: ILoanStats;
  loans?: ILoan[];
}

const LoanStats = ({ stats, loans = [] }: Props) => {
  const activePrincipal = stats
    ? (stats.disbursedAmount || 0) +
      (stats.overdueAmount || 0) +
      (stats.approvedAmount || 0)
    : 0;

  const displayLoanAmount =
    activePrincipal > 0 ? activePrincipal : stats?.totalAmount || 0;

  const interestAmount = activePrincipal * 0.1;

  const totalLifetimeRepaid = stats?.repaidLoan?.totalRepaidAmount || 0;
  const activeRepaid =
    stats?.activeLoanRepaidAmount !== undefined
      ? stats.activeLoanRepaidAmount
      : totalLifetimeRepaid;

  const balance =
    activePrincipal > 0
      ? Math.max(0, activePrincipal + interestAmount - activeRepaid)
      : 0;

  const activeLoan =
    loans.find(
      (l) =>
        l.loanStatus === "disbursed" ||
        l.loanStatus === "overdue" ||
        l.loanStatus === "approved"
    ) || loans[0];

  const activeLoansDuration = activeLoan?.loanDuration || "-";

  return (
    <StatsWrapper>
      <Stat title="Loan Amount" value={formatPrice(displayLoanAmount)} />
      <Stat title="Interest (10%)" value={formatPrice(interestAmount)} />
      <Stat title="Amount Paid" value={formatPrice(totalLifetimeRepaid)} />
      <Stat title="Balance" value={formatPrice(balance)} />
      <Stat title="Duration" value={activeLoansDuration} />
    </StatsWrapper>
  );
};

export default LoanStats;
