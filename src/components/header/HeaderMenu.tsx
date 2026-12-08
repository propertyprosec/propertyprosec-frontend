"use client";

import Link from "next/link";
import React from "react";
import SearchInput from "../inputs/SearchInput";
import { MenuIcon } from "lucide-react";
import { headerMenu } from "./headerData";
import { SIGN_IN_ROUTE, UPLOAD_PROPERTY_ROUTE } from "@/constants/routes";
import MobileMenu from "./MobileMenu";
import Logo from "../misc/Logo";
import CustomButton from "../buttons/CustomButton";
import { useUser } from "@/hooks/useUser";
import { usePathname } from "next/navigation";

const HeaderMenu = () => {
  const [openMenu, setOpenMenu] = React.useState(false);
  const mobileMenuRef = React.useRef<HTMLDivElement>(null);
  const { isLoggedIn } = useUser();
  const pathname = usePathname();

  React.useEffect(() => {
    setOpenMenu(false);
  }, [pathname]);

  const handleMenu = () => {
    setOpenMenu(!openMenu);
  };

  const closeMobileMenuOnOverlayClick = (event: React.MouseEvent) => {
    if (
      mobileMenuRef.current &&
      !mobileMenuRef.current.contains(event.target as Node)
    ) {
      setOpenMenu(false);
    }
  };

  const handlePostPropertyClick = () => {
    if (!isLoggedIn) {
      return SIGN_IN_ROUTE;
    } else {
      return UPLOAD_PROPERTY_ROUTE;
    }
  };

  return (
    <header className="bg-white/95 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="mx-auto flex h-16 max-w-screen-xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Logo />

          <nav aria-label="Global" className="hidden md:block">
            <ul className="flex items-center gap-1 text-sm">
              {headerMenu.map((menu, index) => {
                const isActive =
                  pathname === menu.url ||
                  (menu.url !== "/" && pathname?.startsWith(menu.url + "/"));
                return (
                  <li key={`${menu.name}${index}`}>
                    <Link
                      className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-primary/10 text-primary font-semibold"
                          : "text-gray-600 hover:text-gray-900 hover:bg-gray-100/80"
                      }`}
                      href={menu.url}
                      prefetch
                    >
                      {menu.name}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 sm:gap-3">
            {!isLoggedIn && (
              <CustomButton
                href={SIGN_IN_ROUTE}
                as="link"
                variant="outline"
                linkClassName="w-auto px-3 py-2 text-xs sm:px-4 sm:text-sm font-medium"
              >
                Sign In
              </CustomButton>
            )}

            <CustomButton
              as="link"
              variant="primary"
              href={handlePostPropertyClick()}
              linkClassName="w-auto px-3 py-2 text-xs sm:px-4 sm:text-sm font-medium whitespace-nowrap"
            >
              <span className="sm:hidden">Post</span>
              <span className="hidden sm:inline">Post Property</span>
            </CustomButton>
          </div>

          <button
            onClick={handleMenu}
            className="inline-flex items-center justify-center rounded-lg p-2 text-gray-600 transition hover:bg-gray-100 hover:text-gray-900 md:hidden"
            aria-expanded={openMenu}
            aria-label="Toggle menu"
          >
            <MenuIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Mobile Menu Overlay and Content */}
        {openMenu && (
          <div
            className="fixed inset-0 top-16 bg-black/40 backdrop-blur-[1px] z-[1000]"
            onClick={closeMobileMenuOnOverlayClick}
          >
            <div
              ref={mobileMenuRef}
              className="fixed left-0 h-[calc(100vh-4rem)] w-[18.5rem] max-w-[85vw] bg-white rounded-r-2xl shadow-2xl animate-in slide-in-from-left duration-200"
            >
              <nav
                aria-label="Global"
                className="h-full overflow-y-auto px-4 pt-5 pb-6"
              >
                <MobileMenu
                  isLoggedIn={isLoggedIn}
                  onNavigate={() => setOpenMenu(false)}
                />
              </nav>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};

export default HeaderMenu;
