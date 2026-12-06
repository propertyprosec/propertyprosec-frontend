import React, { Suspense } from "react";
import { adminGuard } from "@/lib/admin";
import { fetchAdminCoInvestments } from "@/services/admin-flexibility.service";
import AdminCoInvestmentsManager from "@/components/admin/AdminCoInvestmentsManager";
import Spinner from "@/components/misc/Spinner";

export const metadata = {
  title: "Co-Investments Governance | Admin",
};

async function CoInvestmentsContent() {
  const { token } = await adminGuard();
  const res = await fetchAdminCoInvestments(
    token,
    { limit: 50 },
    { cache: "no-store" }
  );

  return <AdminCoInvestmentsManager projects={res?.data?.data || []} />;
}

export default function AdminCoInvestmentsPage() {
  return (
    <Suspense
      fallback={
        <Spinner
          fullScreen={false}
          size="md"
          message="Loading co-investment offerings..."
        />
      }
    >
      <CoInvestmentsContent />
    </Suspense>
  );
}
