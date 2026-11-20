import { getCachedServerSession } from "@/authConfig";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import React from "react";
import LoanDetail from "@/components/loans/LoanDetail";
import { getLoanById } from "@/services/loan.service";
import { ILoanWithDetails } from "@/interface/loan";

export const metadata: Metadata = {
  title: "Loan Details",
};

interface PageProps {
  params: Promise<{ id: string }>;
}

async function Page({ params }: PageProps) {
  const { id } = await params;
  const session = await getCachedServerSession();

  if (!session || !session.user || !session.user?.token) {
    redirect("/");
  }

  const loanResponse = await getLoanById(id, session.user.token, {
    cache: "force-cache",
    next: { revalidate: 120, tags: [`loan-${id}`] },
  });

  return (
    <LoanDetail
      loanId={id}
      initialLoan={(loanResponse?.data as ILoanWithDetails) || null}
    />
  );
}

export default Page;

