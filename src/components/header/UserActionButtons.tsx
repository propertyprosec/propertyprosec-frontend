"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Building2,
  CalendarCheck,
  ChevronDown,
  CreditCard,
  LogOut,
  Package,
  Plus,
  Settings,
  ShoppingBag,
} from "lucide-react";
import { USER_ROLE } from "@/constants/user";
import { IUser } from "@/interface/user";
import {
  MY_INSPECTIONS_ROUTE,
  MY_PURCHASES_ROUTE,
  PROFILE_SETTING_ROUTE,
  SIGN_OUT_ROUTE,
  SUBSCRIPTION_ROUTE,
  UPLOAD_PRODUCT_ROUTE,
  UPLOAD_PROPERTY_ROUTE,
} from "@/constants/routes";
import CustomButton from "../buttons/CustomButton";
import { usePathname } from "next/navigation";
import { getInitials } from "@/lib/user";

interface UserActionButtonsProps {
  user: IUser;
  isMobile?: boolean;
}

const UserActionButtons = ({ user, isMobile }: UserActionButtonsProps) => {
  const pathname = usePathname();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [postMenuOpen, setPostMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const postMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDropdownOpen(false);
    setPostMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
      if (
        postMenuRef.current &&
        !postMenuRef.current.contains(event.target as Node)
      ) {
        setPostMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isSellerRole =
    user?.role === USER_ROLE.LANDLORD ||
    user?.role === USER_ROLE.DEVELOPER ||
    user?.role === USER_ROLE.LAWYER;

  const canPostProperty = isSellerRole || user?.role === USER_ROLE.ADMIN;
  const canPostProduct = Boolean(user?.role && user.role !== USER_ROLE.BUYER);

  const firstName = user?.fullName?.split(" ")?.[0] || "Account";

  if (isMobile) {
    return (
      <div className="flex flex-col space-y-2 w-full">
        {(canPostProperty || canPostProduct) && (
          <div className="grid grid-cols-2 gap-2 pb-2 border-b border-gray-100">
            {canPostProperty && (
              <Link
                href={UPLOAD_PROPERTY_ROUTE}
                prefetch
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-primary text-white hover:bg-blue400 transition-colors"
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Post Property</span>
              </Link>
            )}
            {canPostProduct && (
              <Link
                href={UPLOAD_PRODUCT_ROUTE}
                prefetch
                className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-primary text-primary bg-primary/5 hover:bg-primary/10 transition-colors"
              >
                <Package className="w-3.5 h-3.5" />
                <span>Post Product</span>
              </Link>
            )}
          </div>
        )}
        {isSellerRole && (
          <Link
            href={SUBSCRIPTION_ROUTE}
            prefetch
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            <CreditCard className="w-4 h-4 text-gray-500" />
            <span>Subscriptions &amp; Plans</span>
          </Link>
        )}
        {user?.role !== USER_ROLE.ADMIN && (
          <Link
            href={MY_INSPECTIONS_ROUTE}
            prefetch
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            <CalendarCheck className="w-4 h-4 text-gray-500" />
            <span>My Inspections</span>
          </Link>
        )}
        <Link
          href={`${PROFILE_SETTING_ROUTE}/${user?.slug}`}
          prefetch
          className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100"
        >
          <Settings className="w-4 h-4 text-gray-500" />
          <span>Account Settings</span>
        </Link>
        <Link
          href={SIGN_OUT_ROUTE}
          prefetch
          className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      {/* Unified Post Listing Dropdown (when user can post both Property & Product) */}
      {canPostProperty && canPostProduct ? (
        <div className="relative" ref={postMenuRef}>
          <button
            type="button"
            onClick={() => setPostMenuOpen((prev) => !prev)}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg bg-primary hover:bg-blue400 text-white text-xs sm:text-sm font-medium shadow-sm transition-colors"
            aria-expanded={postMenuOpen}
            aria-haspopup="true"
          >
            <Plus className="w-4 h-4" />
            <span>Post Listing</span>
            <ChevronDown
              className={`w-3.5 h-3.5 ml-0.5 opacity-85 transition-transform duration-150 ${
                postMenuOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {postMenuOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-xl bg-white border border-gray-200 shadow-lg p-1.5 z-50">
              <Link
                href={UPLOAD_PROPERTY_ROUTE}
                prefetch
                className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-gray-50 transition-colors group"
              >
                <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-primary group-hover:text-white transition-colors">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-900">
                    Post a Property
                  </p>
                  <p className="text-[11px] text-gray-500 leading-snug mt-0.5">
                    List residential, commercial, or land for rent or sale
                  </p>
                </div>
              </Link>

              <Link
                href={UPLOAD_PRODUCT_ROUTE}
                prefetch
                className="flex items-start gap-3 p-2.5 rounded-lg hover:bg-gray-50 transition-colors group mt-0.5"
              >
                <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-primary group-hover:text-white transition-colors">
                  <Package className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-900">
                    Post a Product
                  </p>
                  <p className="text-[11px] text-gray-500 leading-snug mt-0.5">
                    Sell building materials, fixtures, or home equipment
                  </p>
                </div>
              </Link>
            </div>
          )}
        </div>
      ) : (
        canPostProduct && (
          <CustomButton
            linkClassName="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium w-auto"
            href={UPLOAD_PRODUCT_ROUTE}
            as="link"
            variant="primary"
          >
            <Plus className="w-4 h-4" />
            <span>Post Product</span>
          </CustomButton>
        )
      )}

      {/* Profile Dropdown */}
      <div className="relative" ref={dropdownRef}>
        <button
          type="button"
          onClick={() => setDropdownOpen((prev) => !prev)}
          className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl border border-gray-200 hover:border-gray-300 bg-white hover:bg-gray-50/80 transition-all text-gray-700"
          aria-expanded={dropdownOpen}
          aria-haspopup="true"
        >
          <span className="w-7 h-7 rounded-full bg-primary/10 text-primary text-xs font-semibold flex items-center justify-center shrink-0">
            {getInitials(user?.fullName || "U")}
          </span>
          <div className="text-left leading-tight">
            <p className="text-xs font-semibold text-gray-900 truncate max-w-[96px]">
              {firstName}
            </p>
            {user?.role && (
              <p className="text-[10px] capitalize text-gray-500">
                {user.role}
              </p>
            )}
          </div>
          <ChevronDown
            className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-150 ${
              dropdownOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {dropdownOpen && (
          <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white border border-gray-200 shadow-lg py-1.5 z-50">
            <div className="px-3.5 py-2.5 border-b border-gray-100">
              <p className="text-xs font-semibold text-gray-900 truncate">
                {user?.fullName}
              </p>
              <p className="text-[11px] text-gray-500 truncate mt-0.5">
                {user?.email}
              </p>
            </div>

            <div className="py-1">
              {isSellerRole && (
                <Link
                  href={SUBSCRIPTION_ROUTE}
                  prefetch
                  className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
                >
                  <CreditCard className="w-4 h-4 text-gray-400" />
                  <span>Subscriptions &amp; Plans</span>
                </Link>
              )}

              {user?.role !== USER_ROLE.ADMIN && (
                <Link
                  href={MY_INSPECTIONS_ROUTE}
                  prefetch
                  className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
                >
                  <CalendarCheck className="w-4 h-4 text-gray-400" />
                  <span>My Inspections</span>
                </Link>
              )}

              {user?.role === USER_ROLE.BUYER && (
                <Link
                  href={MY_PURCHASES_ROUTE}
                  prefetch
                  className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
                >
                  <ShoppingBag className="w-4 h-4 text-gray-400" />
                  <span>My Purchases</span>
                </Link>
              )}

              <Link
                href={`${PROFILE_SETTING_ROUTE}/${user?.slug}`}
                prefetch
                className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
              >
                <Settings className="w-4 h-4 text-gray-400" />
                <span>Account Settings</span>
              </Link>
            </div>

            <div className="border-t border-gray-100 pt-1 mt-0.5">
              <Link
                href={SIGN_OUT_ROUTE}
                prefetch
                className="flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserActionButtons;
