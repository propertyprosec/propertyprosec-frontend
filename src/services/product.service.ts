import { $requestWithoutToken, $requestWithToken } from "@/api/general";
import { IMeta, IFetchOptions } from "@/interface/general";
import { buildNextTags } from "@/lib/cacheTags";
import { IProduct } from "@/interface/product";
import { safeServiceCall } from "@/lib/safeService";
import { addParamsToUrl, safeJsonParse } from "@/lib/general";

export interface IFetchAllProductsResponse {
  data: IProduct[];
  meta: IMeta;
}

export interface IProductFilters {
  categories?: string[] | string;
  categoryId?: string;
  subcategoryId?: string;
  locations?: string[] | string;
  pricing?: string[] | string;
  minPrice?: number;
  maxPrice?: number;
  condition?: string[] | string;
  status?: string;
  search?: string;
  searchQuery?: string;
  page?: number;
  limit?: number;
  aff?: string;
  shop?: string;
  frontPage?: string;
}

export const createProduct = async ({
  formData,
  accessToken,
}: {
  formData: FormData;
  accessToken: string;
}) => {
  const response = await $requestWithToken.postFormData<IProduct>(
    "/products",
    accessToken,
    formData
  );
  return response;
};

export const fetchAllProducts = async (
  filters?: IProductFilters,
  options?: IFetchOptions
) => {
  return safeServiceCall(async () => {
    const params = new URLSearchParams();

    if (filters?.categories) {
      const categories = Array.isArray(filters.categories)
        ? filters.categories
        : safeJsonParse(filters.categories, []);
      if (categories.length > 0) {
        params.append("categories", JSON.stringify(categories));
      }
    }
    if (filters?.categoryId) {
      params.append("categoryId", filters.categoryId);
    }
    if (filters?.subcategoryId) {
      params.append("subcategoryId", filters.subcategoryId);
    }
    if (filters?.locations) {
      const locations = Array.isArray(filters.locations)
        ? filters.locations
        : safeJsonParse(filters.locations, []);
      if (locations.length > 0) {
        params.append("locations", JSON.stringify(locations));
      }
    }
    if (filters?.pricing) {
      const pricing = Array.isArray(filters.pricing)
        ? filters.pricing
        : safeJsonParse(filters.pricing, []);
      if (pricing.length > 0) {
        params.append("pricing", JSON.stringify(pricing));
      }
    }
    if (filters?.condition) {
      if (Array.isArray(filters.condition)) {
        if (filters.condition.length > 0) {
          params.append("condition", JSON.stringify(filters.condition));
        }
      } else {
        params.append("condition", filters.condition);
      }
    }
    if (filters?.minPrice !== undefined) {
      params.append("minPrice", String(filters.minPrice));
    }
    if (filters?.maxPrice !== undefined) {
      params.append("maxPrice", String(filters.maxPrice));
    }
    if (filters?.status) {
      params.append("status", filters.status);
    }
    if (filters?.search || filters?.searchQuery) {
      params.append("search", String(filters.search || filters.searchQuery));
    }
    if (filters?.page) {
      params.append("page", String(filters.page));
    }
    if (filters?.limit) {
      params.append("limit", String(filters.limit));
    }
    if (filters?.aff) {
      params.append("aff", filters.aff);
    }
    if (filters?.shop) {
      params.append("shop", filters.shop);
    }
    if (filters?.frontPage) {
      params.append("frontPage", filters.frontPage);
    }

    const url = `/products${params.toString() ? `?${params.toString()}` : ""}`;
    const nextConfig = buildNextTags(["products"], options);

    const response = await $requestWithoutToken.get<IFetchAllProductsResponse>(
      url,
      options?.cache ?? "force-cache",
      nextConfig
    );
    return response;
  });
};

export const fetchMyProducts = async (
  token: string,
  query?: {
    categories?: string[];
    locations?: string[];
    pricing?: string[];
    condition?: string;
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  },
  options?: IFetchOptions
) => {
  return safeServiceCall(async () => {
    const nextConfig = buildNextTags(["my-products"], options);

    const response = await $requestWithToken.get<IFetchAllProductsResponse>(
      addParamsToUrl(`/products/me`, query || {}),
      token,
      options?.cache ?? "force-cache",
      nextConfig
    );
    return response;
  });
};

export const fetchProductById = async (
  productId: string,
  token?: string,
  options?: IFetchOptions
) => {
  return safeServiceCall(async () => {
    const nextConfig = buildNextTags([`product-${productId}`], options);

    if (!token) {
      return $requestWithoutToken.get<IProduct>(
        `/products/${productId}`,
        options?.cache ?? "force-cache",
        nextConfig
      );
    }

    return $requestWithToken.get<IProduct>(
      `/products/${productId}`,
      token,
      options?.cache ?? "force-cache",
      nextConfig
    );
  });
};

export const updateProduct = async ({
  formData,
  accessToken,
  productId,
}: {
  formData: FormData;
  accessToken: string;
  productId: string;
}) => {
  const response = await $requestWithToken.putFormData<IProduct>(
    `/products/${productId}`,
    accessToken,
    formData
  );
  return response;
};

export const deleteProduct = async ({
  productId,
  accessToken,
}: {
  productId: string;
  accessToken: string;
}) => {
  const response = await $requestWithToken.delete(
    `/products/${productId}`,
    accessToken
  );
  return response;
};
