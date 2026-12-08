import {
  ADMIN_AUDIT_LOGS_ROUTE,
  ADMIN_CATEGORIES_ROUTE,
  ADMIN_CO_INVESTMENTS_ROUTE,
  ADMIN_FRONT_PAGE_ROUTE,
  ADMIN_INSPECTIONS_ROUTE,
  ADMIN_LOANS_ROUTE,
  ADMIN_ORDERS_ROUTE,
  ADMIN_OVERVIEW_ROUTE,
  ADMIN_PAYOUTS_ROUTE,
  ADMIN_PRODUCTS_ROUTE,
  ADMIN_PROPERTIES_ROUTE,
  ADMIN_SETTINGS_ROUTE,
  ADMIN_SUBSCRIPTION_ROUTE,
  ADMIN_USERS_ROUTE,
  SIGN_OUT_ROUTE,
} from "@/constants/routes";
import {
  ClipboardCheckIcon,
  FolderTree,
  History,
  HomeIcon,
  Landmark,
  LayoutDashboard,
  LogOutIcon,
  Newspaper,
  Package,
  Settings,
  ShieldCheck,
  UsersIcon,
  Wallet,
} from "lucide-react";
import SubscriptionIcon from "../icons/Subscription";
import LoanIcon from "../icons/Loan";

export interface IAdminMenu {
  name: string;
  url: string;
  icon: React.ComponentType<{ className?: string; strokeColor?: string }>;
  adminOnly?: boolean;
  requiredPermission?: string;
  iconType?: "lucid" | "custom";
}

export const AdminMenuData: IAdminMenu[] = [
  {
    name: "Overview",
    url: ADMIN_OVERVIEW_ROUTE,
    icon: LayoutDashboard,
    adminOnly: true,
    requiredPermission: "overview.view",
    iconType: "lucid",
  },
  {
    name: "Properties",
    url: ADMIN_PROPERTIES_ROUTE,
    icon: HomeIcon,
    adminOnly: true,
    requiredPermission: "listings.manage",
    iconType: "lucid",
  },
  {
    name: "Products",
    url: ADMIN_PRODUCTS_ROUTE,
    icon: Package,
    adminOnly: true,
    requiredPermission: "listings.manage",
    iconType: "lucid",
  },
  {
    name: "Categories & Catalog",
    url: ADMIN_CATEGORIES_ROUTE,
    icon: FolderTree,
    adminOnly: true,
    requiredPermission: "categories.manage",
    iconType: "lucid",
  },
  {
    name: "Front Page",
    url: ADMIN_FRONT_PAGE_ROUTE,
    icon: Newspaper,
    adminOnly: true,
    requiredPermission: "front_page.manage",
    iconType: "lucid",
  },
  {
    name: "Inspections",
    url: ADMIN_INSPECTIONS_ROUTE,
    icon: ClipboardCheckIcon,
    adminOnly: true,
    requiredPermission: "inspections.manage",
    iconType: "lucid",
  },
  {
    name: "Escrow Orders",
    url: ADMIN_ORDERS_ROUTE,
    icon: ShieldCheck,
    adminOnly: true,
    requiredPermission: "orders.manage",
    iconType: "lucid",
  },
  {
    name: "Loans",
    url: ADMIN_LOANS_ROUTE,
    icon: LoanIcon,
    adminOnly: true,
    requiredPermission: "loans.manage",
    iconType: "custom",
  },
  {
    name: "Co-Investments",
    url: ADMIN_CO_INVESTMENTS_ROUTE,
    icon: Landmark,
    adminOnly: true,
    requiredPermission: "co_investments.manage",
    iconType: "lucid",
  },
  {
    name: "Payouts & Invoices",
    url: ADMIN_PAYOUTS_ROUTE,
    icon: Wallet,
    adminOnly: true,
    requiredPermission: "withdrawals.manage",
    iconType: "lucid",
  },
  {
    name: "Subscriptions & Plans",
    url: ADMIN_SUBSCRIPTION_ROUTE,
    icon: SubscriptionIcon,
    adminOnly: true,
    requiredPermission: "plans.manage",
    iconType: "custom",
  },
  {
    name: "Users & Roles",
    url: ADMIN_USERS_ROUTE,
    icon: UsersIcon,
    adminOnly: true,
    requiredPermission: "users.manage",
    iconType: "lucid",
  },
  {
    name: "Platform Settings",
    url: ADMIN_SETTINGS_ROUTE,
    icon: Settings,
    adminOnly: true,
    requiredPermission: "settings.manage",
    iconType: "lucid",
  },
  {
    name: "Audit Logs",
    url: ADMIN_AUDIT_LOGS_ROUTE,
    icon: History,
    adminOnly: true,
    requiredPermission: "audit_logs.view",
    iconType: "lucid",
  },
  {
    name: "Logout",
    url: SIGN_OUT_ROUTE,
    icon: LogOutIcon,
    adminOnly: true,
    iconType: "lucid",
  },
];
