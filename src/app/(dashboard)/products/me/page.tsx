import { authConfig } from "@/authConfig";
import { HOME_ROUTE } from "@/constants/routes";
import { USER_ROLE } from "@/constants/user";
import { fetchMyProducts } from "@/services/product.service";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import React, { Suspense } from "react";
import Spinner from "@/components/misc/Spinner";
import MyProducts from "@/components/products/MyProducts";
import {
  ensureAuthenticatedSession,
  withServerAuth,
} from "@/lib/serverAuthGuard";

type ISearchParams = Promise<{
  categories?: string;
  locations?: string;
  pricing?: string;
  condition?: string;
  search?: string;
  status?: string;
  page?: string;
  limit?: string;
  [key: string]: string | string[] | undefined;
}>;

async function Page({ searchParams }: { searchParams: ISearchParams }) {
  const queries = await searchParams;
  const session = ensureAuthenticatedSession(
    await getServerSession(authConfig)
  );
  const token = session.user?.token || session.accessToken || "";

  if (session.user.role === USER_ROLE.BUYER) {
    redirect(HOME_ROUTE);
  }

  const statusQuery =
    (Array.isArray(queries?.status) ? queries?.status[0] : queries?.status) ??
    "all";

  const filterParams = {
    status: statusQuery === "all" ? undefined : statusQuery,
    search: queries?.search,
    page: queries?.page ? parseInt(queries.page) : 1,
    limit: queries?.limit ? parseInt(queries.limit) : 12,
  };

  const myProducts = await withServerAuth(() =>
    fetchMyProducts(token, filterParams, {
      cache: "no-cache",
      next: {
        tags: [
          "my-products",
          session.user?.id ? `my-products-${session.user.id}` : undefined,
        ].filter(Boolean) as string[],
      },
    })
  );

  return (
    <Suspense
      fallback={
        <Spinner fullScreen={false} size="md" message="Loading products..." />
      }
    >
      <MyProducts
        products={myProducts?.data?.data || []}
        meta={myProducts?.data?.meta}
      />
    </Suspense>
  );
}

export default Page;
