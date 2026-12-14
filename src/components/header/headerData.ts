import {
  ABOUT_ROUTE,
  CONTACT_ROUTE,
  DASHBOARD_AFFILIATE_ROUTE,
  DASHBOARD_LOAN_ROUTE,
  DASHBOARD_TAKE_LOAN_ROUTE,
  HOME_ROUTE,
  MY_LISTING_ROUTE,
  MY_PRODUCTS_ROUTE,
  MY_PURCHASES_ROUTE,
  MY_INSPECTIONS_ROUTE,
  ORDERS_ROUTE,
  WALLET_ROUTE,
  CO_INVEST_ROUTE,
  PRODUCTS_ROUTE,
  PROPERTIES_ROUTE,
  SUBSCRIPTION_ROUTE,
} from "@/constants/routes";
import { USER_ROLE } from "@/constants/user";
import {
  HomeIcon,
  InformationCircleIcon,
  EnvelopeIcon,
} from "@heroicons/react/24/outline";
import MarketPlaceIcon from "../icons/MarketPlace";
import ListingIcon from "../icons/Listing";
import SubscriptionIcon from "../icons/Subscription";
import LoanIcon from "../icons/Loan";
import { Building2, DollarSign, Package, ShieldCheck, Wallet } from "lucide-react";
import { IUserRole } from "@/interface/user";

export interface MenuItemData {
  name: string;
  url: string;
  icon: React.ComponentType<any>;
  allowedRoles?: string[];
}

export const headerMenu = [
  {
    name: "Home",
    url: HOME_ROUTE,
    icon: HomeIcon,
  },
  {
    name: "Properties",
    url: PROPERTIES_ROUTE,
    icon: MarketPlaceIcon,
  },
  {
    name: "Products",
    url: PRODUCTS_ROUTE,
    icon: Package,
  },
  {
    name: "About",
    url: ABOUT_ROUTE,
    icon: InformationCircleIcon,
  },
  {
    name: "Contact",
    url: CONTACT_ROUTE,
    icon: EnvelopeIcon,
  },
];

export const DashboardHeaderData: MenuItemData[] = [
  {
    name: "Properties",
    url: PROPERTIES_ROUTE,
    icon: MarketPlaceIcon,
  },
  {
    name: "Products",
    url: PRODUCTS_ROUTE,
    icon: Package,
  },
  {
    name: "My Properties",
    url: MY_LISTING_ROUTE,
    icon: ListingIcon,
    allowedRoles: [USER_ROLE.LANDLORD, USER_ROLE.DEVELOPER, USER_ROLE.LAWYER],
  },
  {
    name: "My Products",
    url: MY_PRODUCTS_ROUTE,
    icon: Package,
    allowedRoles: [
      USER_ROLE.LANDLORD,
      USER_ROLE.DEVELOPER,
      USER_ROLE.LAWYER,
      USER_ROLE.AFFILIATE,
    ],
  },
  {
    name: "My Shop",
    url: MY_LISTING_ROUTE,
    icon: ListingIcon,
    allowedRoles: [USER_ROLE.AFFILIATE],
  },
  {
    name: "Affiliate",
    url: DASHBOARD_AFFILIATE_ROUTE,
    icon: DollarSign,
    allowedRoles: [USER_ROLE.AFFILIATE],
  },
  {
    name: "Loans",
    url: DASHBOARD_LOAN_ROUTE,
    icon: LoanIcon,
  },
  {
    name: "Inspections",
    url: MY_INSPECTIONS_ROUTE,
    icon: ListingIcon,
    allowedRoles: [USER_ROLE.BUYER],
  },
  {
    name: "My Purchases",
    url: MY_PURCHASES_ROUTE,
    icon: DollarSign,
    allowedRoles: [USER_ROLE.BUYER],
  },
  {
    name: "Escrow Orders",
    url: ORDERS_ROUTE,
    icon: ShieldCheck,
  },
  {
    name: "Wallet",
    url: WALLET_ROUTE,
    icon: Wallet,
    allowedRoles: [USER_ROLE.LANDLORD, USER_ROLE.DEVELOPER, USER_ROLE.LAWYER],
  },
  {
    name: "Co-Invest",
    url: CO_INVEST_ROUTE,
    icon: Building2,
  },
];

export const getFilteredDashboardMenuItems = (userRole?: IUserRole) => {
  return DashboardHeaderData.filter((item) => {
    // If no allowedRoles specified, show to all users
    if (!item.allowedRoles) {
      return true;
    }
    return userRole && item.allowedRoles.includes(userRole);
  });
};
