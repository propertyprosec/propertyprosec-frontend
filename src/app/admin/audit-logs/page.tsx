import React, { Suspense } from "react";
import { adminGuard } from "@/lib/admin";
import { fetchAdminAuditLogs } from "@/services/admin-flexibility.service";
import AdminAuditLogsViewer from "@/components/admin/AdminAuditLogsViewer";
import Spinner from "@/components/misc/Spinner";

export const metadata = {
  title: "Admin Audit Logs | PropertySec",
};

type SearchParams = Promise<{
  page?: string;
  search?: string;
  entityType?: string;
}>;

async function AuditLogsContent({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { token } = await adminGuard();
  const params = await searchParams;
  const res = await fetchAdminAuditLogs(
    token,
    {
      page: params.page ? Number(params.page) : 1,
      limit: 40,
      search: params.search,
      entityType: params.entityType,
    },
    { cache: "no-store" }
  );

  return <AdminAuditLogsViewer logs={res?.data?.data || []} />;
}

export default function AdminAuditLogsPage(props: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense
      fallback={
        <Spinner
          fullScreen={false}
          size="md"
          message="Loading admin audit trail..."
        />
      }
    >
      <AuditLogsContent searchParams={props.searchParams} />
    </Suspense>
  );
}
