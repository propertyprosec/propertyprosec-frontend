"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { showToaster } from "@/lib/general";
import { signOut, useSession } from "next-auth/react";
import { googleLogout } from "@react-oauth/google";
import { LogOut, ArrowLeft } from "lucide-react";
import CustomButton from "../buttons/CustomButton";
import { logoutApi } from "@/services/auth.service";
import { useLocalStore } from "@/store/state/localStore";

const Logout = () => {
  const router = useRouter();
  const { data } = useSession();
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    if (!data || !data?.accessToken) {
      showToaster("You are not currently logged in.", "destructive");
      return;
    }

    try {
      setLoading(true);

      // Fire-and-forget server-side token revocation (keepalive ensures completion across navigation)
      void logoutApi(data.accessToken);

      // Clear client-side sessions immediately
      useLocalStore.getState().clear();
      document.cookie =
        "token=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
      document.cookie =
        "role=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
      googleLogout();

      await signOut({ redirect: false });

      showToaster("You have been successfully logged out.", "success");

      // Redirect to home page after successful logout
      window.location.replace("/");
    } catch (error) {
      console.error("Logout error:", error);
      showToaster("Failed to logout. Please try again.", "destructive");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[65vh] px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm text-center">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 border border-red-100 text-red-600">
          <LogOut className="h-5 w-5" />
        </div>

        <h1 className="text-xl font-bold text-gray-900 tracking-tight mb-2">
          Sign out of your account?
        </h1>

        <p className="text-sm text-gray-500 leading-relaxed mb-6">
          Clicking sign out will end your active session
          {data?.user?.email ? (
            <>
              {" "}
              for <span className="font-medium text-gray-800">{data.user.email}</span>
            </>
          ) : null}
          . You will need to sign in again to access your dashboard.
        </p>

        <div className="flex flex-col-reverse sm:flex-row items-center gap-3">
          <CustomButton
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={loading}
            className="w-full sm:w-1/2 flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Cancel
          </CustomButton>
          <CustomButton
            type="button"
            variant="destructive"
            loading={loading}
            loadingText="Signing out..."
            onClick={handleLogout}
            className="w-full sm:w-1/2"
          >
            Sign Out
          </CustomButton>
        </div>
      </div>
    </div>
  );
};

export default Logout;
