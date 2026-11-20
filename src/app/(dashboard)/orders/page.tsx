"use client";

import React from "react";
import EscrowOrdersManager from "@/components/orders/EscrowOrdersManager";
import { useUser } from "@/hooks/useUser";
import { USER_ROLE } from "@/constants/user";

export default function OrdersPage() {
  const { user } = useUser();

  const isVendor =
    user?.role === USER_ROLE.LANDLORD ||
    user?.role === USER_ROLE.DEVELOPER ||
    user?.role === USER_ROLE.LAWYER;

  const isAdmin = user?.role === USER_ROLE.ADMIN;

  return (
    <div className="space-y-6">
      <EscrowOrdersManager
        mode={isAdmin ? "admin" : isVendor ? "vendor" : "buyer"}
      />
    </div>
  );
}
