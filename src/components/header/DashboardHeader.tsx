"use client";

import React, { useState } from "react";
import { getFilteredDashboardMenuItems } from "./headerData";
import Logo from "../misc/Logo";
import { Menu, X } from "lucide-react";
import { USER_ROLE } from "@/constants/user";
import { useUser } from "@/hooks/useUser";
import { usePathname } from "next/navigation";
import { IUser } from "@/interface/user";
import { cn } from "@/lib/utils";
import MenuItem from "./MenuItem";
import DashboardMobileMenu from "./DashboardMobileMenu";
import UserActionButtons from "./UserActionButtons";
import SearchInput from "../inputs/SearchInput";

const DashboardHeader = ({ className }: { className?: string }) => {
  const { user } = useUser();
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const menuRef = React.useRef<HTMLDivElement>(null);

  const isAdmin = user?.role === USER_ROLE.ADMIN;

  const getCurrentSection = () => {
    const filteredMenuData = getFilteredDashboardMenuItems(user?.role);
    const currentRoute = filteredMenuData.find((item) => item.url === pathname);

    return currentRoute?.name || "Dashboard";
  };

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  React.useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

  const handleSearch = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      console.log("Searching for:", searchQuery);
    }
  };

  const filteredMenuItems = getFilteredDashboardMenuItems(user?.role);
  const menuItems = filteredMenuItems.map((menu, index) => (
    <MenuItem key={`${menu.name}${index}`} menu={menu} pathname={pathname} />
  ));

  return (
    <header
      className={cn(
        "bg-white/95 backdrop-blur-sm border-b border-gray-200 text-base z-40 sticky top-0",
        className
      )}
    >
      <div className="mx-auto flex h-16 max-w-screen-xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left side - Logo & Nav */}
        <div className="flex items-center gap-6">
          <Logo />
          {/* Show section title on mobile for non-admin users */}
          {!isAdmin && (
            <div className="md:hidden flex items-center">
              <span className="h-5 w-px bg-gray-200 mx-2.5" aria-hidden="true" />
              <h1 className="text-sm font-semibold text-gray-800 truncate max-w-[160px]">
                {getCurrentSection()}
              </h1>
            </div>
          )}

          {!isAdmin && (
            <nav aria-label="Global" className="hidden md:block">
              <ul className="flex items-center gap-1 text-sm">{menuItems}</ul>
            </nav>
          )}
        </div>

        {/* Right side - User actions & mobile menu toggle */}
        <div className="flex items-center gap-3">
          {/* Mobile menu toggle (hidden for admin) */}
          {!isAdmin && (
            <div className="md:hidden" ref={menuRef}>
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="p-2 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors"
                aria-label="Toggle menu"
              >
                {isMenuOpen ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </button>

              <DashboardMobileMenu
                isOpen={isMenuOpen}
                menuItems={menuItems}
                user={user as IUser}
              />
            </div>
          )}

          {/* Right side - User actions (desktop, and mobile for admin) */}
          <div className={isAdmin ? "block" : "hidden md:block"}>
            <UserActionButtons user={user as IUser} />
          </div>
        </div>
      </div>
    </header>
  );
};

export default DashboardHeader;
