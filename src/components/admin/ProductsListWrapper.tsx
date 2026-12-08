import AdminProducts from "@/components/admin/Products";
import ErrorDisplay from "@/components/misc/ErrorDisplay";
import { adminGuard } from "@/lib/admin";
import { fetchAllProductsAdmin } from "@/services/admin.service";
import React from "react";

interface IProps {
  searchParams: {
    status?: string;
    page?: string;
    limit?: string;
    [key: string]: string | string[] | undefined;
  };
}

export default async function ProductsListWrapper({ searchParams }: IProps) {
  const { token } = await adminGuard();

  const status = searchParams?.status || "all";

  const products = await fetchAllProductsAdmin(
    token,
    {
      status,
      page: searchParams?.page ? parseInt(searchParams.page) : 1,
      limit: searchParams?.limit ? parseInt(searchParams.limit) : 20,
    },
    {
      cache: "force-cache",
      next: { revalidate: 300, tags: ["admin-products"] },
    }
  );

  if (!products?.success) {
    return <ErrorDisplay message="Failed to fetch product listings" />;
  }

  return (
    <AdminProducts
      products={products?.data?.data || []}
      meta={products?.data?.meta}
    />
  );
}
