import React, { Suspense } from "react";
import { adminGuard } from "@/lib/admin";
import {
  fetchAdminInvoices,
  fetchAdminWithdrawals,
} from "@/services/admin-flexibility.service";
import PayoutsAndInvoicesManager from "@/components/admin/PayoutsAndInvoicesManager";
import Spinner from "@/components/misc/Spinner";

export const metadata = {
  title: "Affiliate Payouts & Invoices | Admin",
};

type SearchParams = Promise<{
  tab?: string;
  status?: string;
}>;

async function PayoutsContent({ searchParams }: { searchParams: SearchParams }) {
  const { token } = await adminGuard();
  const params = await searchParams;

  const [withdrawalsRes, invoicesRes] = await Promise.all([
    fetchAdminWithdrawals(
      token,
      { status: params.status || "ALL", limit: 40 },
      { cache: "no-store" }
    ),
    fetchAdminInvoices(token, { limit: 40 }, { cache: "no-store" }),
  ]);

  return (
    <PayoutsAndInvoicesManager
      withdrawals={withdrawalsRes?.data?.withdrawals || []}
      withdrawalStats={
        withdrawalsRes?.data?.statistics || {
          pendingCount: 0,
          pendingAmount: 0,
          paidCount: 0,
          paidAmount: 0,
          rejectedCount: 0,
        }
      }
      invoices={invoicesRes?.data?.data || []}
      initialTab={params.tab === "invoices" ? "invoices" : "withdrawals"}
    />
  );
}

export default function AdminPayoutsPage(props: {
  searchParams: SearchParams;
}) {
  return (
    <Suspense
      fallback={
        <Spinner
          fullScreen={false}
          size="md"
          message="Loading payouts & invoices..."
        />
      }
    >
      <PayoutsContent searchParams={props.searchParams} />
    </Suspense>
  );
}
