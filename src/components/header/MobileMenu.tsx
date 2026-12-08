"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { headerMenu } from "./headerData";

interface Props {
  isLoggedIn?: boolean;
  onNavigate?: () => void;
}

const MobileMenu = ({ onNavigate }: Props) => {
  const pathname = usePathname();

  return (
    <div className="flex flex-col">
      <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
        Menu
      </p>

      <ul className="flex flex-col gap-1">
        {headerMenu.map((menu, index) => {
          const isActive =
            pathname === menu.url ||
            (menu.url !== "/" && pathname?.startsWith(menu.url + "/"));
          const Icon = menu.icon;

          return (
            <li key={`${menu.name}${index}`}>
              <Link
                href={menu.url}
                prefetch
                onClick={onNavigate}
                className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors ${
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-gray-700 hover:bg-gray-100"
                }`}
              >
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                    isActive
                      ? "bg-primary text-white"
                      : "bg-gray-100 text-gray-600 group-hover:bg-white"
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span
                  className={`flex-1 text-[15px] ${
                    isActive ? "font-semibold" : "font-medium"
                  }`}
                >
                  {menu.name}
                </span>
                <ChevronRight
                  className={`h-4 w-4 ${
                    isActive ? "text-primary" : "text-gray-300"
                  }`}
                />
              </Link>
            </li>
          );
        })}
      </ul>

    </div>
  );
};

export default MobileMenu;
