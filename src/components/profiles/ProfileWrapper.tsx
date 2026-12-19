"use client";

import { IUser } from "@/interface/user";
import { ICountry } from "@/interface/location";
import React, { useState } from "react";
import Link from "next/link";
import UserBanner from "./UserBanner";
import ProfileDocumentsSection from "./ProfileDocumentsSection";
import PropertyCard from "../property/PropertyCard";
import ProductCard from "../products/ProductCard";
import { useSession } from "next-auth/react";
import { useUser } from "@/hooks/useUser";
import { USER_ROLE } from "@/constants/user";
import AdminEditUserForm from "../forms/AdminEditUserForm";
import { deleteAccount } from "@/services/admin.service";
import CustomModal from "../modal/CustomModal";
import DeleteSummary from "../modal/DeleteSummary";
import { showToaster } from "@/lib/general";
import { Button } from "../ui/button";
import { useRouter } from "next/navigation";
import { ADMIN_USERS_ROUTE } from "@/constants/routes";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { revalidateCacheTags } from "@/actions/cache";

interface Props {
  user: IUser;
  countries?: ICountry[];
}

const ProfileWrapper = ({ user, countries = [] }: Props) => {
  const { user: appUser, token } = useUser();
  const { data: session } = useSession();
  const isAdmin =
    appUser?.role === USER_ROLE.ADMIN && !(session as any)?.impersonating;
  const isOwnProfile = Boolean(appUser?.id && appUser.id === user.id);
  const canViewDocuments = isAdmin || isOwnProfile;

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [expandedSections, setExpandedSections] = useState({
    personal: true,
    business: true,
    address: true,
    banking: true,
  });

  const router = useRouter();
  const userProperties = user.properties || [];
  const userProducts = user.products || [];

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const handleDeleteAccount = async () => {
    if (!isAdmin || !token) return;

    try {
      setIsDeleting(true);
      await deleteAccount(token, user.id);
      revalidateCacheTags([
        "admin-users",
        "admin-subscribed-users",
        "fetchUserById",
      ]).catch((error) => {
        console.error("Failed to revalidate admin user tags:", error);
      });
      showToaster("Account deleted successfully", "success");
      router.push(ADMIN_USERS_ROUTE);
    } catch (error) {
      console.error("Failed to delete account:", error);
      showToaster("Failed to delete account", "destructive");
    } finally {
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  const formatSensitiveInfo = (
    value: string | undefined,
    isSensitive = false
  ) => {
    if (!value) return undefined;
    if (isSensitive && !isAdmin) return "••••••••••";
    return value;
  };

  return (
    <div className="space-y-4 md:space-y-6 pb-20 md:pb-8">
      {/* Admin Back Navigation */}
      {isAdmin && (
        <div>
          <Link
            href={ADMIN_USERS_ROUTE}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-primary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Users
          </Link>
        </div>
      )}

      {/* User Banner */}
      <UserBanner
        user={user}
        isAdmin={isAdmin}
        isOwnProfile={isOwnProfile}
        showAdminBadge
        setShowDeleteModal={setShowDeleteModal}
        onEditClick={() => setShowEditModal(true)}
      />

      {/* Delete Confirmation Modal */}
      <CustomModal
        isShown={showDeleteModal}
        setIsShown={setShowDeleteModal}
        contentClass="max-w-md"
        title={`Delete ${user.fullName}'s Account`}
      >
        <div>
          <div className="mb-6">
            <DeleteSummary
              itemName={user.fullName}
              details={[user.email, user.role]}
              consequences={[
                "The account and its profile information will be permanently removed.",
                "The user will no longer be able to sign in.",
              ]}
            />
          </div>
          <div className="flex justify-end gap-3">
            <Button
              onClick={() => setShowDeleteModal(false)}
              variant="outline"
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              onClick={handleDeleteAccount}
              variant="destructive"
              disabled={isDeleting}
            >
              {isDeleting ? "Deleting..." : "Delete Account"}
            </Button>
          </div>
        </div>
      </CustomModal>

      {/* Edit User Modal */}
      <CustomModal
        isShown={showEditModal}
        setIsShown={setShowEditModal}
        contentClass="max-w-2xl"
        title={`Edit ${user.fullName}'s Profile`}
      >
        <AdminEditUserForm
          user={user}
          token={token || ""}
          countries={countries}
          onSuccess={() => {
            setShowEditModal(false);
            window.location.reload();
          }}
          onCancel={() => setShowEditModal(false)}
        />
      </CustomModal>

      {/* Uploaded Documents Section (Owner & Admin) */}
      {canViewDocuments && (
        <ProfileDocumentsSection
          user={user}
          isAdmin={isAdmin}
          isOwnProfile={isOwnProfile}
        />
      )}

      {/* Profile Details Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 md:gap-6">
        <ProfileSectionCard
          title="Personal Information"
          isExpanded={expandedSections.personal}
          onToggle={() => toggleSection("personal")}
        >
          {isAdmin && <ProfileFieldRow label="NIN" value={user.nin} />}
          {isAdmin && (
            <ProfileFieldRow
              label="BVN"
              value={formatSensitiveInfo(user.bvn, true)}
            />
          )}
          <ProfileFieldRow
            label="State of Origin"
            value={user.stateOfOrigin}
          />
          <ProfileFieldRow label="Nationality" value={user.nationality} />
          {canViewDocuments && (
            <ProfileFieldRow
              label="Next of Kin"
              value={user.nextOfKinName}
            />
          )}
          {(isAdmin || (isOwnProfile && user.religion)) && (
            <ProfileFieldRow label="Religion" value={user.religion} />
          )}
        </ProfileSectionCard>

        <ProfileSectionCard
          title="Business Information"
          isExpanded={expandedSections.business}
          onToggle={() => toggleSection("business")}
        >
          <ProfileFieldRow label="Business Name" value={user.businessName} />
          <ProfileFieldRow
            label="Registration Number"
            value={user.businessRegNo}
          />
          <ProfileFieldRow
            label="Business Address"
            value={user.businessAddress}
          />
          {isAdmin && typeof user.monthlySalary === "number" && (
            <ProfileFieldRow
              label="Monthly Salary"
              value={`₦${user.monthlySalary.toLocaleString()}`}
            />
          )}
        </ProfileSectionCard>

        <ProfileSectionCard
          title="Address Information"
          isExpanded={expandedSections.address}
          onToggle={() => toggleSection("address")}
        >
          <ProfileFieldRow
            label="State of Residence"
            value={user.stateOfResidence}
          />
          <ProfileFieldRow
            label="City of Residence"
            value={user.cityOfResidence}
          />
          {canViewDocuments && (
            <ProfileFieldRow label="Full Address" value={user.homeAddress} />
          )}
        </ProfileSectionCard>

        {isAdmin && (
          <ProfileSectionCard
            title="Banking Information"
            isExpanded={expandedSections.banking}
            onToggle={() => toggleSection("banking")}
          >
            <ProfileFieldRow label="Bank Name" value={user.bankName} />
            <ProfileFieldRow
              label="Account Number"
              value={formatSensitiveInfo(user.bankAccountNumber, true)}
            />
            <ProfileFieldRow
              label="Account Name"
              value={formatSensitiveInfo(user.bankAccountName, true)}
            />
          </ProfileSectionCard>
        )}
      </div>

      {/* Properties Listed by User */}
      {userProperties.length > 0 && (
        <section className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-4 py-4 md:px-6 flex items-center justify-between border-b border-gray-100">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base md:text-lg font-semibold text-gray-900">
                Properties Listed
              </h2>
              <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                {userProperties.length}
              </span>
            </div>
            {isAdmin && (
              <Link
                href={`/admin/users/${user.id}/properties`}
                className="text-xs sm:text-sm font-medium text-primary hover:underline"
              >
                Manage Properties
              </Link>
            )}
          </div>
          <div className="p-4 md:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {userProperties.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        </section>
      )}

      {/* Products Listed by User */}
      {userProducts.length > 0 && (
        <section className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-4 py-4 md:px-6 flex items-center justify-between border-b border-gray-100">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base md:text-lg font-semibold text-gray-900">
                Products Listed
              </h2>
              <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                {userProducts.length}
              </span>
            </div>
          </div>
          <div className="p-4 md:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {userProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                showModerationStatus={canViewDocuments}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

interface ProfileSectionCardProps {
  title: string;
  isExpanded: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

const ProfileSectionCard: React.FC<ProfileSectionCardProps> = ({
  title,
  isExpanded,
  onToggle,
  children,
}) => (
  <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
    <button
      type="button"
      onClick={onToggle}
      className="w-full px-4 py-3.5 md:px-6 md:py-4 flex items-center justify-between bg-gray-50 md:bg-transparent border-b border-gray-100 md:cursor-default"
    >
      <h2 className="text-base md:text-lg font-semibold text-gray-900">
        {title}
      </h2>
      <ChevronDown
        className={cn("w-5 h-5 text-gray-500 transition-transform md:hidden", {
          "rotate-180": isExpanded,
        })}
      />
    </button>

    <div
      className={cn("divide-y divide-gray-100 px-4 md:px-6", {
        "hidden md:block": !isExpanded,
      })}
    >
      {children}
    </div>
  </div>
);

interface ProfileFieldRowProps {
  label: string;
  value?: string | null;
}

const ProfileFieldRow: React.FC<ProfileFieldRowProps> = ({ label, value }) => (
  <div className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 sm:gap-4">
    <span className="text-xs md:text-sm font-medium text-gray-500 shrink-0">
      {label}
    </span>
    <span
      className={cn(
        "text-xs md:text-sm sm:text-right break-words",
        value ? "text-gray-900" : "text-gray-400"
      )}
    >
      {value || "Not provided"}
    </span>
  </div>
);

export default ProfileWrapper;
