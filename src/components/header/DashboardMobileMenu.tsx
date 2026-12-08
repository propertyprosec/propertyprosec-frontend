import React from "react";
import { IUser } from "@/interface/user";
import UserActionButtons from "./UserActionButtons";

interface DashboardMobileMenuProps {
  isOpen: boolean;
  menuItems: React.ReactNode;
  user: IUser;
}

const DashboardMobileMenu = ({ isOpen, menuItems, user }: DashboardMobileMenuProps) => (
  <div
    className={`md:hidden ${
      isOpen ? "block" : "hidden"
    } absolute top-16 left-0 right-0 bg-white border-b border-gray-200 shadow-lg z-50`}
  >
    <nav className="px-4 py-3">
      <ul className="flex flex-col space-y-1">{menuItems}</ul>
    </nav>
    <div className="px-4 py-3 border-t border-gray-100 bg-gray-50/50">
      <UserActionButtons user={user} isMobile={true} />
    </div>
  </div>
);

export default DashboardMobileMenu;
