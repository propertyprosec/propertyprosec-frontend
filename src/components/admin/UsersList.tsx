"use client";

import React, { useState, useTransition } from "react";
import TableSearch from "../tables/TableSearch";
import CustomTable from "../tables/CustomTable";
import { IStatus, IUser, IUserRole, IUserRoleEnum } from "@/interface/user";
import { AdminPermission, AdminSubRole } from "@/interface/admin";
import { updateUserAdminRoleAction } from "@/actions/admin-flexibility";
import { showToaster } from "@/lib/general";
import { formatDate } from "@/lib/date";
import { useRouter } from "next/navigation";
import { PROFILE_ROUTE } from "@/constants/routes";
import { cn } from "@/lib/utils";
import { Stat, StatsWrapper } from "../misc/Stat";
import CustomButton from "../buttons/CustomButton";
import RegisterUserModal from "./RegisterUserModal";
import { ChevronDown, Eye, ListFilter, Shield, X } from "lucide-react";
import { IMeta } from "@/interface/general";
import CustomPagination from "../misc/CustomPagination";
import { useQueryString } from "@/hooks/useQueryString";
import { startCase } from "lodash";
import { SelectField } from "@/components/ui/select-field";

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

const ALL_ADMIN_PERMISSIONS: { id: AdminPermission; label: string }[] = [
  { id: "overview.view", label: "View Overview" },
  { id: "plans.manage", label: "Manage Plans & Pricing" },
  { id: "subscriptions.manage", label: "Grant Subscriptions" },
  { id: "categories.manage", label: "Manage Categories & Catalog" },
  { id: "settings.manage", label: "Edit Platform Fees & Rules" },
  { id: "listings.manage", label: "Moderate Properties & Products" },
  { id: "front_page.manage", label: "Pin/Exclude Front-Page Items" },
  { id: "inspections.manage", label: "Manage Inspections" },
  { id: "loans.manage", label: "Approve/Disburse Loans" },
  { id: "orders.manage", label: "Resolve Escrow Orders" },
  { id: "withdrawals.manage", label: "Approve/Refund Affiliate Payouts" },
  { id: "invoices.manage", label: "Verify Bank Invoices" },
  { id: "co_investments.manage", label: "Manage Co-Investments" },
  { id: "users.manage", label: "Manage Users" },
  { id: "admins.manage", label: "Manage Admin Roles" },
  { id: "audit_logs.view", label: "View Audit Logs" },
];

const UsersList = (props: Props) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [roleModalUser, setRoleModalUser] = useState<{
    user: IUser;
    role: IUserRole;
    adminRole: AdminSubRole;
    customPermissions: AdminPermission[];
  } | null>(null);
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
              <div className="flex flex-col gap-0.5">
                <span className="inline-flex items-center capitalize px-2.5 py-0.5 rounded-md text-xs font-medium bg-gray-100 text-gray-700 w-fit">
                  {user.role}
                </span>
                {user.role === "admin" && (
                  <span className="text-[10px] font-semibold text-primary capitalize">
                    {startCase(user.adminRole || "super_admin")}
                  </span>
                )}
              </div>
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
              <div className="flex flex-wrap gap-2">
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
                  Listings
                </CustomButton>
                <CustomButton
                  variant="outline"
                  onClick={(e) => {
                    e.stopPropagation();
                    let parsedPerms: AdminPermission[] = [];
                    if (user.adminPermissions) {
                      try {
                        parsedPerms = JSON.parse(user.adminPermissions);
                      } catch {
                        parsedPerms = [];
                      }
                    }
                    setRoleModalUser({
                      user,
                      role: user.role,
                      adminRole:
                        (user.adminRole as AdminSubRole) || "moderator",
                      customPermissions: Array.isArray(parsedPerms)
                        ? parsedPerms
                        : [],
                    });
                  }}
                  className="flex items-center gap-1.5 text-xs h-8 px-2.5"
                >
                  <Shield size={13} />
                  Role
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

      {roleModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-xl w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-gray-900">
                  Manage Role & Admin Access
                </h3>
                <p className="text-xs text-gray-500">
                  {roleModalUser.user.fullName} ({roleModalUser.user.email}) • ID:{" "}
                  <span className="font-mono">{roleModalUser.user.id}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRoleModalUser(null)}
                className="p-1 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Account Role
                </label>
                <SelectField
                  value={roleModalUser.role}
                  onChange={(e) =>
                    setRoleModalUser({
                      ...roleModalUser,
                      role: e.target.value as IUserRole,
                    })
                  }
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm capitalize"
                >
                  {IUserRoleEnum.map((r) => (
                    <option key={r} value={r}>
                      {startCase(r)}
                    </option>
                  ))}
                </SelectField>
              </div>

              {roleModalUser.role === "admin" && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Admin Sub-Role Tier
                    </label>
                    <SelectField
                      value={roleModalUser.adminRole}
                      onChange={(e) =>
                        setRoleModalUser({
                          ...roleModalUser,
                          adminRole: e.target.value as AdminSubRole,
                        })
                      }
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                    >
                      <option value="super_admin">
                        Super Admin (Full Platform & Role Control)
                      </option>
                      <option value="finance_admin">
                        Finance Admin (Pricing, Escrow, Loans, Payouts & Invoices)
                      </option>
                      <option value="moderator">
                        Moderator (Listings, Categories, Inspections & Front-Page)
                      </option>
                    </SelectField>
                  </div>

                  {roleModalUser.adminRole !== "super_admin" && (
                    <div className="rounded-xl border border-gray-200 bg-gray-50 p-3.5 space-y-2">
                      <p className="text-xs font-semibold text-gray-800">
                        Additional Extra Permissions (Optional)
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto">
                        {ALL_ADMIN_PERMISSIONS.map((perm) => {
                          const checked =
                            roleModalUser.customPermissions.includes(perm.id);
                          return (
                            <label
                              key={perm.id}
                              className="inline-flex items-center gap-2 text-xs text-gray-700 cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => {
                                  const next = e.target.checked
                                    ? [
                                        ...roleModalUser.customPermissions,
                                        perm.id,
                                      ]
                                    : roleModalUser.customPermissions.filter(
                                        (p) => p !== perm.id
                                      );
                                  setRoleModalUser({
                                    ...roleModalUser,
                                    customPermissions: next,
                                  });
                                }}
                                className="rounded border-gray-300"
                              />
                              <span>{perm.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                <CustomButton
                  type="button"
                  variant="tertiary"
                  className="w-auto px-4"
                  onClick={() => setRoleModalUser(null)}
                >
                  Cancel
                </CustomButton>
                <CustomButton
                  type="button"
                  variant="primary"
                  disabled={isPending}
                  className="w-auto px-5"
                  onClick={() => {
                    startTransition(async () => {
                      const res: any = await updateUserAdminRoleAction(
                        roleModalUser.user.id,
                        {
                          role: roleModalUser.role,
                          adminRole:
                            roleModalUser.role === "admin"
                              ? roleModalUser.adminRole
                              : null,
                          adminPermissions:
                            roleModalUser.role === "admin" &&
                            roleModalUser.adminRole !== "super_admin"
                              ? roleModalUser.customPermissions
                              : null,
                        }
                      );
                      if (res?.success === false || res?.requestFail) {
                        showToaster(
                          res?.message || "Failed to update user role",
                          "destructive"
                        );
                        return;
                      }
                      showToaster("User role & permissions updated!", "success");
                      setRoleModalUser(null);
                      router.refresh();
                    });
                  }}
                >
                  {isPending ? "Saving..." : "Save Role & Access"}
                </CustomButton>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UsersList;

