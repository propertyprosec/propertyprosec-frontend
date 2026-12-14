import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCachedServerSession } from "@/authConfig";
import { USER_ROLE } from "@/constants/user";
import { CO_INVEST_ROUTE, SIGN_IN_ROUTE } from "@/constants/routes";
import CoInvestmentForm from "@/components/co-invest/CoInvestmentForm";
import Spinner from "@/components/misc/Spinner";

export const metadata = {
  title: "New Co-Investment Offering | PropertySec",
};

const ALLOWED_CREATOR_ROLES = new Set<string>([
  USER_ROLE.LANDLORD,
  USER_ROLE.DEVELOPER,
  USER_ROLE.LAWYER,
  USER_ROLE.ADMIN,
]);

export default async function NewCoInvestmentPage(props: {
  searchParams?: Promise<{ from?: string }>;
}) {
  const session = await getCachedServerSession();
  const user = session?.user;

  if (!session || !user || !user.token) {
    redirect(SIGN_IN_ROUTE);
  }

  if (!user.role || !ALLOWED_CREATOR_ROLES.has(user.role)) {
    redirect(CO_INVEST_ROUTE);
  }

  const searchParams = await props.searchParams;
  const isAdmin = user.role === USER_ROLE.ADMIN;
  const fromAdmin = isAdmin && searchParams?.from === "admin";

  return (
    <Suspense
      fallback={
        <Spinner
          fullScreen={false}
          size="md"
          message="Loading offering form..."
        />
      }
    >
      <CoInvestmentForm
        token={user.token}
        isAdmin={isAdmin}
        fromAdmin={fromAdmin}
      />
    </Suspense>
  );
}
