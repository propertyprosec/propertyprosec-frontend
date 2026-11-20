import React from "react";
import DashboardHeader from "../header/DashboardHeader";
import AdminSideMenu from "../header/AdminSideMenu";

interface Props {
  children: React.ReactNode;
}
const AdminLayout = ({ children }: Props) => {
  return (
    <div className="flex flex-col min-h-screen bg-[#F8FAFC]">
      <DashboardHeader className="sticky top-0 z-30" />

      <div className="flex flex-1">
        <div className="sticky top-16 h-[calc(100vh-4rem)] shrink-0 z-20">
          <AdminSideMenu />
        </div>

        <main className="flex-1 min-w-0 overflow-y-auto">
          <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;

