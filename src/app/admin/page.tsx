import React, { Suspense } from "react";
import { adminGuard } from "@/lib/admin";
import { fetchAdminOverview } from "@/services/admin-flexibility.service";
import AdminOverviewDashboard from "@/components/admin/AdminOverviewDashboard";
import ErrorDisplay from "@/components/misc/ErrorDisplay";
import Spinner from "@/components/misc/Spinner";

export const metadata = {
  title: "Admin Overview | PropertySec",
};

async function OverviewContent() {
  const { token } = await adminGuard();
  const res = await fetchAdminOverview(token, { cache: "no-store" });

  if (!res?.success || !res.data) {
    return (
      <ErrorDisplay
        message={res?.message || "Unable to load admin overview dashboard."}
      />
    );
  }

  return <AdminOverviewDashboard data={res.data} />;
}

export default function AdminOverviewPage() {
  return (
    <Suspense
      fallback={
        <Spinner
          fullScreen={false}
          size="md"
          message="Loading platform overview..."
        />
      }
    >
      <OverviewContent />
    </Suspense>
  );
}
