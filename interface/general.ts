export interface IApiResponse<T> {
  success: boolean;
  data: T;
  message: string;
}

export interface IMeta {
  total: number;
  perPage: number;
  currentPage: number;
  lastPage: number;
  firstPage: number;
  firstPageUrl: string;
  lastPageUrl: string;
  nextPageUrl: string | null;
  previousPageUrl: string | null;
}

export type ICachedRequest =
  | "no-store"
  | "no-cache"
  | "default"
  | "reload"
  | "force-cache"
  | "only-if-cached";

export type IFetchOptions = {
  cache?: ICachedRequest;
  next?: {
    revalidate?: number;
    tags?: string[];
  };
};

export function parseMetaObject<T extends object>(
  meta?: string | T | null
): T {
  if (!meta) return {} as T;
  if (typeof meta === "object" && !Array.isArray(meta)) {
    return meta as T;
  }
  if (typeof meta === "string") {
    try {
      const parsed = JSON.parse(meta);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as T)
        : ({} as T);
    } catch {
      return {} as T;
    }
  }
  return {} as T;
}
