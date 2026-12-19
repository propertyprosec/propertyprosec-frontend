"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { AlertCircle, ArrowRight } from "lucide-react";

import { PROFILE_SETTING_ROUTE } from "@/constants/routes";
import { useUser } from "@/hooks/useUser";
import { IUser } from "@/interface/user";
import {
  getProfileCompletion,
  isBuyerOrVendorRole,
} from "@/lib/profileCompletion";
import { fetchUserInfo } from "@/services/auth.service";
import { useLocalStore } from "@/store/state/localStore";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

const hasFullProfileData = (user?: Partial<IUser> | null): boolean =>
  Boolean(user && Array.isArray(user.profileFiles));

const IncompleteProfileBanner = () => {
  const pathname = usePathname();
  const { user, token } = useUser();
  const setUser = useLocalStore((state) => state.setUser);

  const isTargetRole = isBuyerOrVendorRole(user?.role);
  const isOnProfileSettings = pathname?.startsWith(PROFILE_SETTING_ROUTE);
  const hasFullLocalUser = hasFullProfileData(user as Partial<IUser> | null);

  const meQuery = useQuery({
    queryKey: ["current-user-profile", user?.id, token],
    queryFn: () => fetchUserInfo(token),
    enabled: Boolean(token && isTargetRole && !hasFullLocalUser),
    staleTime: 60_000,
  });

  useEffect(() => {
    if (meQuery.data?.success && meQuery.data?.data) {
      setUser(meQuery.data.data);
    }
  }, [meQuery.data, setUser]);

  if (!isTargetRole || isOnProfileSettings) {
    return null;
  }

  const profileUser = hasFullLocalUser
    ? (user as IUser)
    : meQuery.data?.success
    ? meQuery.data.data
    : null;

  if (!profileUser) {
    return null;
  }

  const { percentage, missingFields, isComplete } =
    getProfileCompletion(profileUser);

  if (isComplete) {
    return null;
  }

  const profileIdentifier = profileUser.slug || profileUser.id;
  const profileHref = `${PROFILE_SETTING_ROUTE}/${profileIdentifier}`;
  const previewMissing = missingFields.slice(0, 3).join(", ");
  const remainingCount = missingFields.length - 3;

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3.5 shadow-sm sm:px-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
            <AlertCircle className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-amber-950">
                  Complete your profile
                </p>
                <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                  {percentage}% complete
                </span>
              </div>
              <p className="mt-0.5 text-xs text-amber-900/90">
                Please finish updating your required details to unlock full
                platform features.{" "}
                {missingFields.length > 0 && (
                  <span className="text-amber-800">
                    Missing: {previewMissing}
                    {remainingCount > 0 ? ` +${remainingCount} more` : ""}.
                  </span>
                )}
              </p>
            </div>

            <div className="flex items-center gap-3 max-w-md">
              <Progress
                value={percentage}
                aria-label="Profile completion"
                className="h-2 flex-1 bg-amber-200/80 [&>div]:bg-amber-600"
              />
              <span className="text-xs font-medium text-amber-900 tabular-nums shrink-0">
                {percentage}%
              </span>
            </div>
          </div>
        </div>

        <Button
          asChild
          size="sm"
          className="shrink-0 bg-amber-700 text-white hover:bg-amber-800 border-amber-700"
        >
          <Link href={profileHref} prefetch>
            <span>Update Profile</span>
            <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Link>
        </Button>
      </div>
    </div>
  );
};

export default IncompleteProfileBanner;
