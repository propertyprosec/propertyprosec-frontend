import ErrorDisplay from "@/components/misc/ErrorDisplay";
import { ICountry } from "@/interface/location";
import { ICategory } from "@/interface/category";
import { fetchCategories } from "@/services/categories.service";
import { fetchAllProducts } from "@/services/product.service";
import { Metadata } from "next";
import React, { Suspense } from "react";
import { fetchACountry } from "@/services/location.service";
import Spinner from "@/components/misc/Spinner";
import AllProducts from "@/components/products/AllProducts";

export const metadata: Metadata = {
  title: "Products",
};

type ISearchParams = Promise<{
  categories?: string;
  locations?: string;
  pricing?: string;
  condition?: string;
  search?: string;
  page?: string;
  limit?: string;
  [key: string]: string | string[] | undefined;
}>;

async function Page({ searchParams }: { searchParams: ISearchParams }) {
  const queries = await searchParams;

  const filterParams = {
    categories: queries?.categories,
    locations: queries?.locations,
    pricing: queries?.pricing,
    condition: queries?.condition,
    search: queries?.search,
    aff: typeof queries?.aff === "string" ? queries.aff : undefined,
    shop: typeof queries?.shop === "string" ? queries.shop : undefined,
    page: queries?.page ? parseInt(queries.page) : 1,
    limit: queries?.limit ? parseInt(queries.limit) : 20,
  };

  const [products, country, categories] = await Promise.all([
    fetchAllProducts(filterParams, {
      cache: "no-cache",
      next: { tags: ["products"] },
    }),
    fetchACountry("161"),
    fetchCategories("product"),
  ]);

  if (!products?.success) {
    return <ErrorDisplay message="Failed to fetch product listings" />;
  }

  return (
    <Suspense
      fallback={
        <Spinner fullScreen={false} size="md" message="Loading products..." />
      }
    >
      <AllProducts
        products={products?.data?.data || []}
        country={country?.data as ICountry}
        categories={(categories?.data as ICategory[]) || []}
        meta={products?.data?.meta}
      />
    </Suspense>
  );
}

export default Page;
