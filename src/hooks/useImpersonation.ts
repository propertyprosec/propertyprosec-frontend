"use client";

import { useCallback, useState } from "react";
import { useSession } from "next-auth/react";
import { startImpersonationAction } from "@/actions/impersonation";
import { useLocalStore } from "@/store/state/localStore";
import { showToaster } from "@/lib/general";
import {
  ADMIN_USERS_ROUTE,
  MY_LISTING_ROUTE,
  PROPERTIES_ROUTE,
} from "@/constants/routes";
import { USER_ROLE } from "@/constants/user";

const getLandingRoute = (role?: string) => {
  switch (role) {
    case USER_ROLE.LANDLORD:
    case USER_ROLE.DEVELOPER:
    case USER_ROLE.LAWYER:
      return MY_LISTING_ROUTE;
    default:
      return PROPERTIES_ROUTE;
  }
};

export const useImpersonation = () => {
  const { data: session, update } = useSession();
  const clearLocalStore = useLocalStore((state) => state.clear);
  const [loading, setLoading] = useState(false);

  const impersonating = (session as any)?.impersonating as
    | { adminId?: string; adminName?: string }
    | undefined;

  const start = useCallback(
    async (userId: string) => {
      setLoading(true);
      try {
        const res: any = await startImpersonationAction(userId);
        if (!res?.success) {
          showToaster(res?.message || "Unable to sign in as this user", "destructive");
          return;
        }
        await update({ impersonate: res.data });
        clearLocalStore();
        window.location.assign(getLandingRoute(res.data.user.role));
      } catch (error) {
        console.error("Failed to start impersonation:", error);
        showToaster("Unable to sign in as this user", "destructive");
      } finally {
        setLoading(false);
      }
    },
    [update, clearLocalStore]
  );

  const stop = useCallback(async () => {
    setLoading(true);
    try {
      await update({ stopImpersonation: true });
      clearLocalStore();
      window.location.assign(ADMIN_USERS_ROUTE);
    } catch (error) {
      console.error("Failed to exit impersonation:", error);
      showToaster("Unable to return to your admin account", "destructive");
    } finally {
      setLoading(false);
    }
  }, [update, clearLocalStore]);

  return { impersonating, start, stop, loading };
};
