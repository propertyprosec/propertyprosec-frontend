import { getCachedServerSession } from "@/authConfig";
import LoanFormWrapper from "@/components/loans/LoanFormWrapper";
import Spinner from "@/components/misc/Spinner";
import { NIGERIAN_COUNTRY_ID } from "@/constants/general";
import { ensureAuthenticatedSession, withServerAuth } from "@/lib/serverAuthGuard";
import { getOngoingLoanRequest } from "@/services/loan.service";
import { fetchACountry } from "@/services/location.service";
import { Metadata } from "next";
import React, { Suspense } from "react";

export const metadata: Metadata = {
  title: "Apply for Loan",
};

async function Page() {
  const session = ensureAuthenticatedSession(await getCachedServerSession());
  const token = session.user?.token || session.accessToken || "";

  const [countries, draftResponse] = await Promise.all([
    fetchACountry(NIGERIAN_COUNTRY_ID),
    withServerAuth(() => getOngoingLoanRequest(token)),
  ]);

  return (
    <Suspense
      fallback={
        <Spinner
          fullScreen={false}
          size="md"
          message="Loading loan application..."
        />
      }
    >
      <LoanFormWrapper
        token={token}
        userId={session.user?.id || ""}
        countries={countries?.data ? [countries.data] : []}
        initialDraftResponse={draftResponse?.data || null}
      />
    </Suspense>
  );
}

export default Page;
