"use client";

import React from "react";
import { useSession } from "next-auth/react";
import { useImpersonation } from "@/hooks/useImpersonation";
import { Button } from "../ui/button";

const ImpersonationBanner = () => {
  const { data: session } = useSession();
  const { impersonating, stop, loading } = useImpersonation();

  if (!impersonating) return null;

  return (
    <div className="sticky top-0 z-[60] w-full border-b border-yellow-200 bg-yellow-50">
      <div className="mx-auto flex max-w-screen-xl items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
        <p className="text-xs sm:text-sm text-yellow-900">
          Signed in as{" "}
          <span className="font-semibold">
            {session?.user?.fullName || session?.user?.email}
          </span>
          {impersonating.adminName ? ` (admin: ${impersonating.adminName})` : ""}
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={stop}
          disabled={loading}
          className="shrink-0"
        >
          {loading ? "Exiting..." : "Exit account"}
        </Button>
      </div>
    </div>
  );
};

export default ImpersonationBanner;
