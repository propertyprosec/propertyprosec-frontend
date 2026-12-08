"use server";

import { $requestWithToken } from "@/api/general";
import { authConfig } from "@/authConfig";
import { cleanServerData, formatServerError } from "@/lib/general";
import { getServerSession } from "next-auth";
import { revalidatePath, revalidateTag } from "next/cache";

export const getAuthUserToken = async () => {
  try {
    const session = await getServerSession(authConfig);
    if (!session || !session.user || !session.user) {
      throw new Error("Unauthorized");
    }
    const user = session.user!;
    return user?.token || "";
  } catch (error) {
    throw error;
  }
};

export const checkIfProductInShop = async (propertyId: string) => {
  try {
    const token = await getAuthUserToken();

    const response = await $requestWithToken.get(
      `/affiliates/property/` + propertyId,
      token,
      "no-cache",
      {
        tags: ["checkIfProductInShop"],
      }
    );

    return response;
  } catch (error) {
    throw error;
  }
};

export const addPropertyToShop = async (propertyId: string) => {
  try {
    const token = await getAuthUserToken();
    const response = await $requestWithToken.post(
      `/affiliates/add-to-shop/`,
      token,
      { propertyId }
    );
    revalidateTag("checkIfProductInShop");
    revalidateTag("affiliate-shop");
    revalidateTag("affiliate-stats");
    revalidatePath("/properties/me");
    revalidatePath(`/properties/${propertyId}`);
    return cleanServerData(response);
  } catch (error) {
    return formatServerError(error);
  }
};

export const removePropertyFromShop = async (propertyId: string) => {
  try {
    const token = await getAuthUserToken();
    const response = await $requestWithToken.post(
      `/affiliates/remove-from-shop/`,
      token,
      { itemId: propertyId, itemType: "property" }
    );
    revalidateTag("checkIfProductInShop");
    revalidateTag("affiliate-shop");
    revalidateTag("affiliate-stats");
    revalidatePath("/properties/me");
    revalidatePath(`/properties/${propertyId}`);
    return cleanServerData(response);
  } catch (error) {
    return formatServerError(error);
  }
};

export const checkIfMarketplaceProductInShop = async (productId: string) => {
  try {
    const token = await getAuthUserToken();
    const response = await $requestWithToken.get(
      `/affiliates/product/` + productId,
      token,
      "no-cache",
      {
        tags: ["checkIfMarketplaceProductInShop"],
      }
    );
    return response;
  } catch (error) {
    throw error;
  }
};

export const addProductToShop = async (productId: string) => {
  try {
    const token = await getAuthUserToken();
    const response = await $requestWithToken.post(
      `/affiliates/add-to-shop/`,
      token,
      { productId }
    );
    revalidateTag("checkIfMarketplaceProductInShop");
    revalidateTag("affiliate-shop");
    revalidateTag("affiliate-stats");
    revalidatePath("/properties/me");
    revalidatePath(`/products/${productId}`);
    return cleanServerData(response);
  } catch (error) {
    return formatServerError(error);
  }
};

export const removeProductFromShop = async (productId: string) => {
  try {
    const token = await getAuthUserToken();
    const response = await $requestWithToken.post(
      `/affiliates/remove-from-shop/`,
      token,
      { itemId: productId, itemType: "product" }
    );
    revalidateTag("checkIfMarketplaceProductInShop");
    revalidateTag("affiliate-shop");
    revalidateTag("affiliate-stats");
    revalidatePath("/properties/me");
    revalidatePath(`/products/${productId}`);
    return cleanServerData(response);
  } catch (error) {
    return formatServerError(error);
  }
};

export const getAffiliateStats = async () => {
  try {
    const token = await getAuthUserToken();
    const response = await $requestWithToken.get(
      `/affiliates/stats/`,
      token
    );
    return response;
  } catch (error) {
    throw error;
  }
};
