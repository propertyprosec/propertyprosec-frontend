"use client";

import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IUser } from "@/interface/user";
import { USER_ROLE } from "@/constants/user";
import { cn } from "@/lib/utils";
import { useSidebar } from "./SidebarContext";

type MenuItem = {
  name: string;
  url: string;
  icon: React.ComponentType<{ className?: string; strokeColor?: string }>;
  adminOnly?: boolean;
  requiredPermission?: string;
  iconType?: "custom" | "lucid";
};

type CustomSideMenuProps = {
  menuItems: MenuItem[];
  user?: IUser;
  variant?: "default" | "admin";
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  children?: React.ReactNode;
};

export function SidebarTrigger({ children }: { children: React.ReactNode }) {
  const { setIsOpen, isOpen } = useSidebar();

  return (
    <button
      type="button"
      onClick={() => setIsOpen(!isOpen)}
      className="focus:outline-none cursor-pointer"
      title={isOpen ? "Collapse sidebar" : "Expand sidebar"}
    >
      {children}
    </button>
  );
}

export function Sidebar({
  className,
  children,
}: {
  variant?: "default" | "admin";
  className?: string;
  children: React.ReactNode;
}) {
  const { isOpen, isMobile } = useSidebar();

  return (
    <aside
      className={cn(
        "bg-white border-r border-gray-200 flex flex-col h-full min-h-0 overflow-hidden pointer-events-auto transition-all duration-200 ease-in-out",
        isMobile
          ? isOpen
            ? "w-64 translate-x-0 shadow-xl"
            : "-translate-x-full w-0 overflow-hidden border-r-0"
          : isOpen
          ? "w-60"
          : "w-16",
        className
      )}
    >
      {children}
    </aside>
  );
}

export function SidebarContent({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const { isOpen } = useSidebar();
  return (
    <div
      className={cn(
        "flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 py-3",
        className
      )}
    >
      <div
        className={
          isOpen ? "space-y-1" : "flex flex-col items-center space-y-1"
        }
      >
        {children}
      </div>
    </div>
  );
}

export function SidebarGroup({ children }: { children: React.ReactNode }) {
  const { isOpen } = useSidebar();
  return (
    <div
      className={isOpen ? "space-y-1" : "flex flex-col items-center space-y-1"}
    >
      {children}
    </div>
  );
}

export function SidebarMenu({ children }: { children: React.ReactNode }) {
  const { isOpen } = useSidebar();
  return (
    <nav
      className={
        isOpen
          ? "flex flex-col space-y-1"
          : "flex flex-col items-center space-y-1"
      }
    >
      {children}
    </nav>
  );
}

export function SidebarMenuItem({ children }: { children: React.ReactNode }) {
  const { isOpen } = useSidebar();
  return <div className={isOpen ? "w-full" : "w-10"}>{children}</div>;
}

export function SidebarMenuButton({
  children,
  isActive,
  className,
}: {
  children: React.ReactNode;
  isActive?: boolean;
  className?: string;
}) {
  const { isOpen } = useSidebar();
  const baseClasses =
    "flex items-center rounded-xl px-3 py-2.5 text-sm font-medium transition-all cursor-pointer";
  const activeClasses = isActive
    ? "bg-primary text-white shadow-2xs"
    : "text-gray-600 hover:bg-gray-100/80 hover:text-gray-900";

  return (
    <div
      className={cn(
        baseClasses,
        activeClasses,
        isOpen ? "w-full" : "w-10 h-10 p-0 justify-center",
        className
      )}
    >
      {children}
    </div>
  );
}

export function SidebarFooter({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("border-t border-gray-100 p-4", className)}>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

export function SidebarSeparator({ className }: { className?: string }) {
  return <div className={cn("my-2 border-t border-gray-100", className)} />;
}

const CustomSideMenu = ({
  menuItems,
  user,
  variant = "default",
  className,
}: CustomSideMenuProps) => {
  const pathname = usePathname();
  const isAdmin = user?.role === USER_ROLE.ADMIN;
  const { isOpen, isMobile } = useSidebar();

  const filteredMenuItems = menuItems.filter((item) => {
    if (item.adminOnly && !isAdmin) return false;
    if (
      item.requiredPermission &&
      isAdmin &&
      user?.resolvedAdminRole &&
      user.resolvedAdminRole !== "super_admin" &&
      Array.isArray(user.resolvedAdminPermissions)
    ) {
      return user.resolvedAdminPermissions.includes(item.requiredPermission);
    }
    return true;
  });

  return (
    <div
      className={cn(
        "flex items-stretch z-30 transition-all duration-200 ease-in-out",
        "fixed top-16 bottom-0 left-0 md:static md:top-auto md:bottom-auto md:h-full",
        isMobile && "pointer-events-none",
        className
      )}
    >
      <Sidebar variant={variant} className={className}>
        <div
          className={cn(
            "flex items-center border-b border-gray-100 px-3 h-12 shrink-0",
            isOpen ? "justify-between" : "justify-center"
          )}
        >
          {isOpen && (
            <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 pl-1">
              {variant === "admin" ? "Admin Console" : "Navigation"}
            </span>
          )}
          <SidebarTrigger>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition-colors">
              {isOpen ? (
                <PanelLeftClose className="h-4 w-4" />
              ) : (
                <PanelLeftOpen className="h-4 w-4" />
              )}
              <span className="sr-only">Toggle Menu</span>
            </div>
          </SidebarTrigger>
        </div>

        <SidebarContent>
          <SidebarGroup>
            <SidebarMenu>
              {filteredMenuItems.map((item) => {
                const isExactRoot =
                  item.url === "/admin" || item.url === "/dashboard";
                const isActive =
                  pathname === item.url ||
                  (!isExactRoot &&
                    item.url !== "/logout" &&
                    pathname?.startsWith(`${item.url}/`));

                return (
                  <SidebarMenuItem key={item.url}>
                    <Link href={item.url} prefetch title={!isOpen ? item.name : undefined}>
                      <SidebarMenuButton isActive={isActive}>
                        <div className="flex items-center">
                          {item.iconType === "custom" ? (
                            <item.icon
                              className="h-4 w-4 shrink-0"
                              strokeColor={isActive ? "white" : "#4B5563"}
                            />
                          ) : (
                            <item.icon
                              className={cn(
                                "h-4 w-4 shrink-0",
                                isActive ? "text-white" : "text-gray-500"
                              )}
                            />
                          )}
                          <span
                            className={cn("ml-3 truncate", {
                              hidden: !isOpen,
                            })}
                          >
                            {item.name}
                          </span>
                        </div>
                      </SidebarMenuButton>
                    </Link>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>

      {isMobile && !isOpen && (
        <div className="mt-3 ml-3 pointer-events-auto self-start">
          <SidebarTrigger>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white border border-gray-200 shadow-xs text-gray-700 hover:bg-gray-50">
              <PanelLeftOpen className="h-4 w-4" />
              <span className="sr-only">Open Menu</span>
            </div>
          </SidebarTrigger>
        </div>
      )}
    </div>
  );
};

export default CustomSideMenu;

