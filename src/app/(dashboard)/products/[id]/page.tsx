import { authConfig } from "@/authConfig";
import { checkIfMarketplaceProductInShop } from "@/actions/affiliates";
import ProductWrapper from "@/components/products/ProductWrapper";
import { USER_ROLE } from "@/constants/user";
import { fetchAllProducts, fetchProductById } from "@/services/product.service";
import { getServerSession } from "next-auth";
import { Metadata, ResolvingMetadata } from "next";
import React from "react";

interface IParams {
  params: Promise<{
    id: string;
  }>;
}

export async function generateMetadata(
  props: IParams,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const params = await props.params;
  const id = params.id;

  const product = await fetchProductById(id, undefined, {
    cache: "no-cache",
    next: { tags: [`product-${id}`] },
  });

  if (!product?.success || !product?.data) {
    return {
      title: "Product Not Found",
    };
  }

  const data = product.data;
  const previousImages = (await parent).openGraph?.images || [];
  const mainImage = data.defaultImageUrl || data.files?.[0]?.fileUrl;

  return {
    title: data.title,
    description: data.description || "View this product on Property Sec",
    openGraph: {
      title: data.title,
      description: data.description || "View this product on Property Sec",
      images: mainImage ? [mainImage, ...previousImages] : previousImages,
    },
  };
}

export default async function Page(props: IParams) {
  const params = await props.params;
  const session = await getServerSession(authConfig);
  const token = session?.user?.token;

  const product = await fetchProductById(params.id, token, {
    cache: "no-cache",
    next: { tags: [`product-${params.id}`] },
  });

  if (!product?.success || !product?.data) {
    return (
      <div className="container mx-auto py-10">
        <p className="text-center text-lg">Product not found</p>
      </div>
    );
  }

  let isInAffiliateShop = false;
  if (session?.user?.role === USER_ROLE.AFFILIATE) {
    try {
      const res = await checkIfMarketplaceProductInShop(params.id);
      isInAffiliateShop = !!res?.data;
    } catch {
      isInAffiliateShop = false;
    }
  }

  const categoryId = product.data.categoryId;
  const similarRes = await fetchAllProducts(
    {
      categoryId: categoryId || undefined,
      status: "published",
      limit: 5,
    },
    {
      cache: "force-cache",
      next: { revalidate: 300, tags: ["products"] },
    }
  );
  let similarProducts = (similarRes?.data?.data || []).filter(
    (item) => item.id !== product.data.id
  );
  if (similarProducts.length === 0 && categoryId) {
    const fallbackRes = await fetchAllProducts(
      { status: "published", limit: 5 },
      {
        cache: "force-cache",
        next: { revalidate: 300, tags: ["products"] },
      }
    );
    similarProducts = (fallbackRes?.data?.data || []).filter(
      (item) => item.id !== product.data.id
    );
  }

  return (
    <ProductWrapper
      product={product.data}
      isInAffiliateShop={isInAffiliateShop}
      similarProducts={similarProducts.slice(0, 4)}
    />
  );
}
