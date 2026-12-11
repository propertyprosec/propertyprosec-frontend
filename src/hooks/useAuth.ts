import { AccessToken } from "../../interface/auth";
import { signIn, signOut, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { googleLogout } from "@react-oauth/google";
import { useLocalStore } from "@/store/state/localStore";
import { $requestWithToken } from "@/api/general";
import { setCookies } from "@/lib/auth";
import { IUser, IUserRole } from "@/interface/user";
import { fetchUserInfo } from "@/services/auth.service";
import {
  ADMIN_OVERVIEW_ROUTE,
  MY_LISTING_ROUTE,
  PROPERTIES_ROUTE,
} from "@/constants/routes";
import { USER_ROLE } from "@/constants/user";

const getRoleDashboardRoute = (role?: IUserRole | string) => {
  switch (role) {
    case USER_ROLE.LANDLORD:
    case USER_ROLE.DEVELOPER:
    case USER_ROLE.LAWYER:
      return MY_LISTING_ROUTE;
    case USER_ROLE.ADMIN:
      return ADMIN_OVERVIEW_ROUTE;
    case USER_ROLE.BUYER:
    case USER_ROLE.AFFILIATE:
    default:
      return PROPERTIES_ROUTE;
  }
};

const resolvePostLoginRoute = (role?: IUserRole | string) => {
  if (typeof window !== "undefined") {
    const callbackUrl = new URLSearchParams(window.location.search).get(
      "callbackUrl"
    );
    if (
      callbackUrl &&
      callbackUrl.startsWith("/") &&
      !callbackUrl.startsWith("//") &&
      callbackUrl !== "/" &&
      !callbackUrl.startsWith("/auth/")
    ) {
      return callbackUrl;
    }
  }
  return getRoleDashboardRoute(role);
};

export const useAuth = () => {
  const { push, refresh } = useRouter();
  const [loading, setLoading] = useState(false);
  const session = useSession();
  const { setUser, clear } = useLocalStore();

  const login = useCallback(
    async (data: AccessToken) => {
      try {
        setLoading(true);
        const userData = await fetchUserInfo(data.token);

        if (!userData?.success || !userData?.data) {
          throw new Error("User not found");
        }

        const user = userData.data as IUser;
        setUser(user);
        setCookies("token", data.token, {
          isoDate: data.expiresAt as string,
        });

        const sessionUser = {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          phoneNumber: user.phoneNumber,
          role: user.role,
          slug: user.slug,
          avatarUrl: user.avatarUrl,
          emailVerified: user.emailVerified,
          hasCompletedProfile: user.hasCompletedProfile,
          hasCompletedRegistration: user.hasCompletedRegistration,
          buyerApproved: user.buyerApproved,
          subscriptionStatus: user.subscriptionStatus,
          subscriptionId: user.subscriptionId,
          adminRole: user.adminRole ?? null,
          resolvedAdminRole: user.resolvedAdminRole ?? null,
          resolvedAdminPermissions: Array.isArray(user.resolvedAdminPermissions)
            ? user.resolvedAdminPermissions
            : undefined,
        };

        const action = await signIn("credentials", {
          user: JSON.stringify(sessionUser),
          token: data.token,
          tokenExpiresAt: data.expiresAt,
          redirect: false,
        });

        if (action?.error) {
          console.log("sign in error msg:", action.error);
          throw new Error("Sign in failed");
        }

        if (action?.ok) {
          const targetRoute = resolvePostLoginRoute(user.role);
          if (typeof window !== "undefined") {
            window.location.replace(targetRoute);
          } else {
            refresh();
            push(targetRoute);
          }
        }
      } catch (error) {
        console.error("Login error:", error);
        throw error;
      } finally {
        setLoading(false);
      }
    },
    [push, refresh, setUser]
  );

  const logout = useCallback(async () => {
    if (!session || !session.data?.accessToken) return;

    setLoading(true);
    try {
      const response = await $requestWithToken.get(
        "/auth/logout",
        session.data.accessToken
      );

      if (!response?.success) {
        throw new Error("Logout failed");
      }

      clear();
      await signOut({ redirect: false });
      googleLogout();
      if (typeof window !== "undefined") {
        window.location.replace("/");
      } else {
        refresh();
        push("/");
      }
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      setLoading(false);
    }
  }, [session, clear, push, refresh]);

  return { login, logout, loading };
};
