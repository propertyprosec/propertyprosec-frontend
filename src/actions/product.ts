"use server";

import { $requestWithToken } from "@/api/general";
import { getAuthUserToken } from "./affiliates";
import { revalidateTag } from "next/cache";
import { cleanServerData, formatServerError } from "@/lib/general";

interface RevalidateProductParams {
  productId?: string;
  includeList?: boolean;
  includeMyProducts?: boolean;
}

export const revalidateProductData = async (
  params?: string | RevalidateProductParams
) => {
  const options: RevalidateProductParams =
    typeof params === "string" ? { productId: params } : params || {};

  const {
    productId,
    includeList = true,
    includeMyProducts = true,
  } = options;

  if (includeList) {
    revalidateTag("products");
    revalidateTag("admin-products");
  }

  if (includeMyProducts) {
    revalidateTag("my-products");
  }

  if (productId) {
    revalidateTag(`product-${productId}`);
  }
};

export const updateProductStatus = async (
  productId: string,
  status: "published" | "rejected" | "closed",
  reason?: string
) => {
  try {
    const token = await getAuthUserToken();
    const response = await $requestWithToken.patch(
      `/products/status/admin/${productId}`,
      token,
      { status, reason }
    );
    await revalidateProductData({ productId });
    return cleanServerData(response);
  } catch (error) {
    return formatServerError(error);
  }
};
