import {
  Building,
  ClipboardCheck,
  CreditCard,
  FolderTree,
  HandCoins,
  History,
  Home,
  Landmark,
  LayoutDashboard,
  Newspaper,
  Package,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { USER_ROLE } from "@/constants/user";

export const useMenuItems = (userRole?: string) => {
  const regularMenuItems = [
    { name: "Dashboard", url: "/dashboard", icon: Home },
    { name: "Products", url: "/products", icon: Package },
    { name: "Properties", url: "/properties", icon: Building },
    { name: "Escrow Orders", url: "/orders", icon: ShieldCheck },
  ];

  const adminMenuItems = [
    { name: "Overview", url: "/admin", icon: LayoutDashboard },
    { name: "Properties", url: "/admin/properties", icon: Building },
    { name: "Products", url: "/admin/products", icon: Package },
    { name: "Categories & Catalog", url: "/admin/categories", icon: FolderTree },
    { name: "Front Page", url: "/admin/front-page", icon: Newspaper },
    { name: "Inspections", url: "/admin/inspections", icon: ClipboardCheck },
    { name: "Escrow Orders", url: "/admin/orders", icon: ShieldCheck },
    { name: "Loans", url: "/admin/loans", icon: HandCoins },
    { name: "Co-Investments", url: "/admin/co-investments", icon: Landmark },
    { name: "Payouts & Invoices", url: "/admin/payouts", icon: Wallet },
    { name: "Subscriptions & Plans", url: "/admin/subscriptions", icon: CreditCard },
    { name: "Users & Roles", url: "/admin/users", icon: Users },
    { name: "Platform Settings", url: "/admin/settings", icon: Settings },
    { name: "Audit Logs", url: "/admin/audit-logs", icon: History },
  ];

  return userRole === USER_ROLE.ADMIN ? adminMenuItems : regularMenuItems;
};
