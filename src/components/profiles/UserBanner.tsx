"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import { IUser } from "@/interface/user";
import Avatar from "./Avatar";
import { approveBuyerAccount, unapproveBuyerAccount } from "@/actions/user";
import { formatWhatsAppPhone, verifyServerResponse } from "@/lib/general";
import { formatDate } from "@/lib/date";
import { PROFILE_SETTING_ROUTE } from "@/constants/routes";
import { toast } from "../ui/use-toast";
import { useImpersonation } from "@/hooks/useImpersonation";
import { useSession } from "next-auth/react";
import { Calendar, Mail, MapPin, Phone } from "lucide-react";

interface UserBannerProps {
  user: IUser;
  onWhatsAppClick?: () => void;
  onDeleteClick?: () => Promise<void> | void;
  onEditClick?: () => void;
  className?: string;
  isAdmin?: boolean;
  isOwnProfile?: boolean;
  showAdminBadge?: boolean;
  setShowDeleteModal?: (show: boolean) => void;
}

const UserBanner: React.FC<UserBannerProps> = ({
  user,
  onWhatsAppClick,
  onEditClick,
  className,
  isAdmin = false,
  isOwnProfile = false,
  showAdminBadge = false,
  setShowDeleteModal,
}) => {
  const [loading, setLoading] = React.useState(false);
  const { data: session } = useSession();
  const { start: startImpersonation, loading: impersonationLoading } =
    useImpersonation();
  const canImpersonate =
    isAdmin && user.role !== "admin" && session?.user?.id !== user.id;

  const handleAccountApproval = async () => {
    try {
      setLoading(true);

      let data;

      if (user.buyerApproved) {
        data = await unapproveBuyerAccount(user.id);
      } else {
        data = await approveBuyerAccount(user.id);
      }

      verifyServerResponse(data);

      toast({
        title: data.message,
        variant: "success",
        duration: 5000,
      });
    } catch (error) {
      console.log(error);
      toast({
        title: "Error",
        description: "An error occured while approving account",
        variant: "destructive",
        duration: 5000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleWhatsAppClick = () => {
    if (onWhatsAppClick) {
      onWhatsAppClick();
      return;
    }

    const formattedPhone = user.phoneNumber
      ? formatWhatsAppPhone(user.phoneNumber)
      : "";

    if (!formattedPhone) {
      toast({
        title: "Unable to WhatsApp",
        description: "User phone number is not available",
        variant: "destructive",
        duration: 3000,
      });
      return;
    }

    window.open(
      `https://wa.me/${formattedPhone}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const locationLabel = [
    user.cityOfResidence,
    user.stateOfResidence,
    user.nationality,
  ]
    .filter(Boolean)
    .join(", ");

  const joinedLabel = user.createdAt
    ? formatDate(user.createdAt, { fallback: "" })
    : "";

  return (
    <div
      className={cn(
        "bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden",
        className
      )}
    >
      <div className="w-full h-24 bg-primary relative">
        <div className="absolute left-6 -bottom-12">
          <Avatar
            imageSrc={
              user.profileFiles?.find(
                (f) => f.fileCategory === "profile_image"
              )?.fileUrl
            }
            name={user.fullName}
            size="xxl"
            userId={user.id}
            className="border-4 border-white"
          />
          {showAdminBadge && user.role === "admin" && (
            <div className="absolute -bottom-1 -right-1 bg-blue-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">
              Admin
            </div>
          )}
        </div>
      </div>

      <div className="pt-16 pb-6 px-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
          <div className="space-y-3 min-w-0">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-bold text-gray-900">
                  {user.fullName}
                </h1>
                <span className="capitalize px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700">
                  {user.role}
                </span>
                {(isAdmin || isOwnProfile) && (
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded text-xs font-medium",
                      user.emailVerified
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                    )}
                  >
                    {user.emailVerified ? "Verified" : "Unverified"}
                  </span>
                )}
                {(isAdmin || isOwnProfile) && user.role === "buyer" && (
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded text-xs font-medium",
                      user.buyerApproved
                        ? "bg-blue-50 text-blue-700"
                        : "bg-gray-100 text-gray-600"
                    )}
                  >
                    {user.buyerApproved ? "Approved Buyer" : "Pending Approval"}
                  </span>
                )}
              </div>

              {user.businessName && (
                <p className="text-sm text-gray-600 mt-1">
                  {user.businessName}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-gray-600">
              {user.email && (
                <div className="flex items-center gap-1.5 min-w-0">
                  <Mail className="w-4 h-4 text-gray-400 shrink-0" />
                  <span className="truncate">{user.email}</span>
                </div>
              )}

              {user.phoneNumber && (
                <div className="flex items-center gap-1.5">
                  <Phone className="w-4 h-4 text-gray-400 shrink-0" />
                  <span>{user.phoneNumber}</span>
                </div>
              )}

              {locationLabel && (
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-gray-400 shrink-0" />
                  <span>{locationLabel}</span>
                </div>
              )}

              {joinedLabel && (
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-gray-400 shrink-0" />
                  <span>Joined {joinedLabel}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Button
              variant="primary"
              onClick={handleWhatsAppClick}
              disabled={!user.phoneNumber}
            >
              WhatsApp
            </Button>

            {isOwnProfile && !isAdmin && (
              <Button asChild variant="outline">
                <Link href={`${PROFILE_SETTING_ROUTE}/${user.id}`}>
                  Edit Profile
                </Link>
              </Button>
            )}

            {isAdmin && onEditClick && (
              <Button variant="outline" onClick={onEditClick}>
                Edit Profile
              </Button>
            )}

            {canImpersonate && (
              <Button
                variant="outline"
                onClick={() => startImpersonation(user.id)}
                disabled={impersonationLoading}
              >
                {impersonationLoading ? "Signing in..." : "Login as User"}
              </Button>
            )}

            {isAdmin && user.role === "buyer" && (
              <Button
                variant="default"
                className={cn({
                  "bg-green-600 text-white hover:bg-green-700 hover:text-white":
                    !user.buyerApproved,
                  "bg-yellow-600 text-white hover:bg-yellow-700 hover:text-white":
                    user.buyerApproved,
                })}
                onClick={handleAccountApproval}
                disabled={loading}
              >
                {user.buyerApproved ? "Withdraw Approval" : "Approve Account"}
              </Button>
            )}

            {isAdmin && (
              <Button
                variant="destructive"
                onClick={() => setShowDeleteModal && setShowDeleteModal(true)}
              >
                Delete Account
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserBanner;
