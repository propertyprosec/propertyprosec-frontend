import DashboardHeader from "@/components/header/DashboardHeader";
import { USER_ROLE } from "@/constants/user";
import { getCachedServerSession } from "@/authConfig";
import React from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import FooterMenu from "@/components/footer/FooterMenu";
import IncompleteProfileBanner from "@/components/profiles/IncompleteProfileBanner";
import { redirect } from "next/navigation";
import { SIGN_IN_ROUTE } from "@/constants/routes";

const DashboardLayout = async ({ children }: { children: React.ReactNode }) => {
  const session = await getCachedServerSession();
  const user = session?.user;

  if (!session || !user) {
    redirect(SIGN_IN_ROUTE);
  }

  const isAdmin = user?.role === USER_ROLE.ADMIN;
  const isAffiliate = user?.role === USER_ROLE.AFFILIATE;

  if (isAdmin) {
    return (
      <>
        <AdminLayout>{children}</AdminLayout>
        <FooterMenu />
      </>
    );
  }

  return (
    <div className="relative bg-[#F8FAFC] min-h-screen flex flex-col">
      <DashboardHeader />
      <main className="mx-auto w-full max-w-screen-xl flex-1 space-y-6 px-4 py-6 sm:px-6 md:py-8 lg:px-8">
        <IncompleteProfileBanner />
        {children}
      </main>
      <FooterMenu />
    </div>
  );
};

export default DashboardLayout;
