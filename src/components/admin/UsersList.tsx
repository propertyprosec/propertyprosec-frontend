"use client";

import React, { useState } from "react";
import TableSearch from "../tables/TableSearch";
import CustomTable from "../tables/CustomTable";
import { IStatus, IUser, IUserRole, IUserRoleEnum } from "@/interface/user";
import { formatDate } from "@/lib/date";
import { useRouter } from "next/navigation";
import { PROFILE_ROUTE } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { Stat, StatsWrapper } from "../misc/Stat";
import CustomButton from "../buttons/CustomButton";
import RegisterUserModal from "./RegisterUserModal";
import { ChevronDown, Eye, ListFilter } from "lucide-react";
import { IMeta } from "@/interface/general";
import CustomPagination from "../misc/CustomPagination";
import { useQueryString } from "@/hooks/useQueryString";
import { startCase } from "lodash";

interface Props {
  initialUsers?: IUser[];
  totalUsers?: number | string;
  subscribedUsers?: number | string;
  showOnlyPaid?: boolean;
  meta?: IMeta;
}

const ROLE_TABS: string[] = ["all", ...IUserRoleEnum];

const isValidRole = (value: string | null): value is IUserRole => {
  if (!value) {
    return false;
  }
  return (IUserRoleEnum as readonly string[]).includes(value);
};

const UsersList = (props: Props) => {
  const router = useRouter();
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const { setQueryParam, getQueryParam } = useQueryString();
  const users = props.initialUsers || [];
  const totalUsers = props.totalUsers || 0;
  const subscribedUsers = props.subscribedUsers || 0;

  const handlePageChange = (page: number) => {
    setQueryParam("page", page.toString());
  };

  const roleParam = getQueryParam("role");
  const selectedRole: IUserRole | "all" = isValidRole(roleParam)
    ? roleParam
    : "all";

  const subscriptionStatus = (status: IStatus) => {
    if (status === "active") {
      return "paid";
    } else {
      return "free";
    }
  };

  const subscriptionFilteredUsers = props.showOnlyPaid
    ? users.filter((user) => user.subscriptionStatus === "active")
    : users;

  const roleFilteredUsers =
    selectedRole === "all"
      ? subscriptionFilteredUsers
      : subscriptionFilteredUsers.filter((user) => user.role === selectedRole);

  return (
    <div className="space-y-6">
      {!props.showOnlyPaid && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
                Users Management
              </h1>
              <p className="text-xs sm:text-sm text-gray-500 mt-1">
                Manage registered buyers, landlords, developers, lawyers, and affiliates.
              </p>
            </div>
            <CustomButton
              variant="primary"
              className="w-auto px-4 self-start sm:self-auto"
              onClick={() => setShowRegisterModal(true)}
            >
              + Add User
            </CustomButton>
          </div>

          <StatsWrapper>
            <Stat
              title="Total Users"
              value={String(totalUsers)}
              subtitle="All registered accounts"
              active={selectedRole === "all"}
              onClick={() => setQueryParam("role", "all")}
            />
            <Stat
              title="Subscribed Users"
              value={String(subscribedUsers)}
              subtitle="Active paid plans"
            />
            <Stat
              title="Free Tier Users"
              value={String(Math.max(0, Number(totalUsers) - Number(subscribedUsers)))}
              subtitle="Standard access"
            />
            <Stat
              title="Showing in View"
              value={String(roleFilteredUsers.length)}
              subtitle={
                selectedRole === "all"
                  ? "All roles"
                  : `Role: ${startCase(selectedRole)}`
              }
            />
          </StatsWrapper>
        </>
      )}
      <div className="bg-white border border-gray-200 rounded-2xl shadow-2xs p-5 sm:p-6">
        <TableSearch
          title={props.showOnlyPaid ? "Subscribers" : ""}
          placeholder="Search by name, email, or phone..."
          rightSlot={
            <div className="relative inline-flex items-center">
              <ListFilter className="w-4 h-4 text-gray-400 absolute left-3.5 pointer-events-none" />
              <select
                aria-label="Filter users by role"
                value={selectedRole}
                onChange={(e) => setQueryParam("role", e.target.value)}
                className="h-11 pl-9 pr-9 rounded-lg border border-gray-300 bg-white hover:border-gray-400 text-sm font-medium text-gray-800 appearance-none cursor-pointer shadow-2xs focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
              >
                {ROLE_TABS.map((role) => (
                  <option key={role} value={role}>
                    {role === "all" ? "All Roles" : startCase(role)}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 pointer-events-none" />
            </div>
          }
        />

        <CustomTable
          tableData={roleFilteredUsers?.map((user) => ({
            id: user.id,
            name: (
              <div>
                <p className="font-medium text-gray-900">{user.fullName}</p>
                {user.email && (
                  <p className="text-xs text-gray-500">{user.email}</p>
                )}
              </div>
            ),
            phone: user.phoneNumber || "-",
            location: user?.stateOfResidence || "-",
            dateJoined: formatDate(user.createdAt),
            role: (
              <span className="inline-flex items-center capitalize px-2.5 py-0.5 rounded-md text-xs font-medium bg-gray-100 text-gray-700">
                {user.role}
              </span>
            ),
            status: (
              <span
                className={cn(
                  "inline-flex items-center capitalize px-2.5 py-1 rounded-full text-xs font-medium",
                  user.subscriptionStatus === "active"
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-gray-100 text-gray-600"
                )}
              >
                {subscriptionStatus(user.subscriptionStatus!)}
              </span>
            ),
            actions: (
              <div className="flex gap-2">
                <CustomButton
                  variant="outline"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (user.role === "affiliate") {
                      router.push(`/admin/affiliates/${user.id}/properties`);
                    } else if (user.role === "buyer") {
                      router.push(`/admin/buyers/${user.id}/properties`);
                    } else {
                      router.push(`/admin/users/${user.id}/properties`);
                    }
                  }}
                  className="flex items-center gap-1.5 text-xs h-8 px-3"
                >
                  <Eye size={14} />
                  View Listings
                </CustomButton>
              </div>
            ),
          }))}
          hiddenColumns={["profileFiles", "id"]}
          isClickable
          emptyTableTitle="No users found"
          emptyTableDescription="No users match the selected role or search filter."
          onRowClick={(item) => {
            router.push(`${PROFILE_ROUTE}/${item.id}`);
          }}
        />
        {props.meta && props.meta.lastPage > 1 && (
          <div className="mt-6">
            <CustomPagination
              currentPage={props.meta.currentPage}
              totalPages={props.meta.lastPage}
              onPageChange={handlePageChange}
            />
          </div>
        )}
      </div>
      <RegisterUserModal
        isShown={showRegisterModal}
        setIsShown={setShowRegisterModal}
      />
    </div>
  );
};

export default UsersList;

