"use server";

import { $requestWithToken } from "@/api/general";
import { getCachedServerSession } from "@/authConfig";
import { USER_ROLE } from "@/constants/user";
import { IUser } from "@/interface/user";
import { handleServerError } from "@/lib/general";
import { fetchUserInfo } from "@/services/auth.service";

export const startImpersonationAction = async (userId: string) => {
  try {
    const session = await getCachedServerSession();
    if (
      !session?.user ||
      session.user.role !== USER_ROLE.ADMIN ||
      (session as any).impersonating
    ) {
      throw new Error("Unauthorized");
    }

    const response: any = await $requestWithToken.post(
      `/admin/impersonate/${userId}`,
      session.accessToken || session.user.token || "",
      {}
    );

    const token: string | undefined = response?.data?.token?.token;
    const expiresAt: string | undefined = response?.data?.token?.expiresAt;
    if (!response?.success || !token) {
      throw new Error(response?.message || "Unable to sign in as this user");
    }

    const info = await fetchUserInfo(token);
    if (!info?.success || !info?.data) {
      throw new Error("Unable to load the user's account");
    }
    const user = info.data as IUser;

    return {
      success: true as const,
      data: {
        token,
        expiresAt,
        user: {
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
        },
      },
    };
  } catch (error) {
    return handleServerError(error) as { success: false; message?: string };
  }
};
