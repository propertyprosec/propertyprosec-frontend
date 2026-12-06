"use client";

import { useQuery } from "@tanstack/react-query";
import { $requestWithoutToken } from "@/api/general";
import { IPublicPlatformConfig } from "@/interface/admin";
import { DEFAULT_PUBLIC_PLATFORM_CONFIG } from "@/services/platform-config.service";

export function usePublicConfig() {
  const query = useQuery({
    queryKey: ["public-platform-config"],
    queryFn: async () => {
      try {
        const res = await $requestWithoutToken.get<IPublicPlatformConfig>(
          "/config/public",
          "no-store"
        );
        return res?.data || DEFAULT_PUBLIC_PLATFORM_CONFIG;
      } catch {
        return DEFAULT_PUBLIC_PLATFORM_CONFIG;
      }
    },
    staleTime: 60_000,
    placeholderData: DEFAULT_PUBLIC_PLATFORM_CONFIG,
  });

  return {
    config: query.data || DEFAULT_PUBLIC_PLATFORM_CONFIG,
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}
