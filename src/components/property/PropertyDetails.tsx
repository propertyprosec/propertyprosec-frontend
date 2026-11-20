"use client";

import React, { useRef } from "react";
import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import { useUser } from "@/hooks/useUser";
import { USER_ROLE } from "@/constants/user";
import { IProperty } from "@/interface/property";
import { IUserRole } from "@/interface/user";
import { formatPrice } from "@/lib/payment";
import { fetchPropertyPurchases } from "@/services/admin.service";
import BathIcon from "../icons/Bath";
import BedIcon from "../icons/Bed";
import ToiletIcon from "../icons/Toilet";
import PropertyFeature from "./PropertyFeature";
import CustomButton from "../buttons/CustomButton";
import { getInitials } from "@/lib/user";

// Dynamic imports for role-specific components (loaded on demand)
const BuyerButtons = dynamic(() => import("./BuyerButtons"), { ssr: false });
const SellerButtons = dynamic(() => import("./SellerButtons"), { ssr: false });
const AdminButtons = dynamic(() => import("./AdminButtons"), { ssr: false });
const AffiliateButtons = dynamic(() => import("./AffiliateButtons"), { ssr: false });
const PreviewButtons = dynamic(() => import("./PreviewButtons"), { ssr: false });
const GuestButtons = dynamic(() => import("./GuestButtons"), { ssr: false });

// Heavy component - only loaded when downloading receipts
const ReceiptDownloader = dynamic(
  () => import("../receipts/PropertyPurchase"),
  { ssr: false }
);

// Import the ref type for typing
import type { ReceiptDownloaderRef } from "../receipts/PropertyPurchase";

interface Props {
  property: IProperty;
  role?: IUserRole;
  isInAffiliateShop?: boolean;
}

// Constants
const SELLER_ROLES = [
  USER_ROLE.LANDLORD,
  USER_ROLE.DEVELOPER,
  USER_ROLE.LAWYER,
];


// Helper functions
const getPricePeriod = (categoryName?: string) => {
  const normalized = categoryName?.toLowerCase();
  if (normalized === "sale") return "";
  if (normalized === "shortlet") return "/day";
  return "/year";
};

const getStatusBadgeClass = (status: string) => {
  switch (status) {
    case "COMPLETED":
      return "bg-green-100 text-green-800";
    case "PENDING":
      return "bg-yellow-100 text-yellow-800";
    default:
      return "bg-red-100 text-red-800";
  }
};

const PropertyHeader: React.FC<{ property: IProperty }> = ({ property }) => {
  const fullLocation = [
    property.street,
    property.address,
    (property as any)?.city?.name,
    property?.state?.name,
  ]
    .filter(Boolean)
    .join(", ");

  const isAvailable = property.availability === "available";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {property.category?.name && (
          <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-primary/10 text-primary capitalize">
            {property.category.name.toLowerCase() === "sale"
              ? "For Sale"
              : property.category.name.toLowerCase() === "rent"
              ? "For Rent"
              : property.category.name}
          </span>
        )}
        <span
          className={`px-2.5 py-1 rounded-md text-xs font-semibold capitalize ${
            isAvailable
              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
              : "bg-red-50 text-red-700 border border-red-200"
          }`}
        >
          {property.availability || "Available"}
        </span>
        {property.type && (
          <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-700 capitalize">
            {property.type}
          </span>
        )}
      </div>

      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
          {property.title}
        </h1>
        {fullLocation && (
          <p className="text-sm text-gray-500 mt-1">{fullLocation}</p>
        )}
      </div>

      <div className="p-4 rounded-xl bg-gray-50 border border-gray-200/80 flex items-baseline justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-gray-500 mb-0.5">
            Listing Price
          </p>
          <p className="text-2xl font-bold text-primary tracking-tight">
            {formatPrice(property.price, property.currency)}
            <span className="text-sm font-normal text-gray-500 ml-1">
              {getPricePeriod(property.category?.name)}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
};

const PropertyFeatures: React.FC<{ property: IProperty }> = ({ property }) => (
  <div className="my-5 grid grid-cols-3 gap-3 p-3.5 rounded-xl border border-gray-200 bg-white text-xs text-gray-600">
    <PropertyFeature icon={<BedIcon />} value={`${property.bedrooms ?? 0} Beds`} />
    <PropertyFeature
      icon={<BathIcon />}
      value={`${property.bathrooms ?? 0} Baths`}
    />
    <PropertyFeature
      icon={<ToiletIcon />}
      value={`${property.toilets ?? 0} Toilets`}
    />
  </div>
);

const SellerInfo: React.FC<{ property: IProperty }> = ({ property }) => (
  <div className="mb-6 p-4 bg-gray-50 border border-gray-200/80 rounded-xl">
    <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2.5">
      Listed By
    </h3>
    <div className="flex items-center space-x-3">
      <div className="w-9 h-9 bg-primary/10 text-primary rounded-full flex items-center justify-center text-xs font-bold shrink-0">
        {getInitials(property.user.fullName)}
      </div>
      <div>
        <p className="text-sm text-gray-900 font-semibold">
          {property.user.fullName}
        </p>
        <p className="text-xs text-gray-500 capitalize">
          {property.user.role || "Verified Lister"}
        </p>
      </div>
    </div>
  </div>
);

const PurchaseInfo: React.FC<{
  purchase: any;
  onDownloadReceipt: (reference: string) => void;
  isOwner: boolean;
}> = ({ purchase, onDownloadReceipt, isOwner }) => (
  <div className="mb-4 last:mb-0 p-3 bg-white rounded border">
    <div className="space-y-2 text-sm text-gray-600">
      <p>
        <span className="font-medium">Buyer Name:</span> {purchase.buyerName}
      </p>
      <p>
        <span className="font-medium">Buyer Email:</span> {purchase.buyerEmail}
      </p>
      {purchase.buyerPhone && (
        <p>
          <span className="font-medium">Buyer Phone:</span>{" "}
          {purchase.buyerPhone}
        </p>
      )}
      <p>
        <span className="font-medium">Purchase Amount:</span>{" "}
        {formatPrice(purchase.purchaseAmount)} {purchase.currency}
      </p>
      <p>
        <span className="font-medium">Purchase Date:</span>{" "}
        {new Date(purchase.createdAt).toLocaleDateString()}
      </p>
      <p>
        <span className="font-medium">Status:</span>
        <span
          className={`ml-1 px-2 py-1 text-xs rounded ${getStatusBadgeClass(
            purchase.purchaseStatus
          )}`}
        >
          {purchase.purchaseStatus}
        </span>
      </p>
    </div>
    {purchase.purchaseStatus === "COMPLETED" && (
      <div className="mt-3">
        <CustomButton
          variant="outline"
          onClick={() => onDownloadReceipt(purchase.transactionReference)}
          className="text-xs"
        >
          Download Receipt
        </CustomButton>
      </div>
    )}
  </div>
);

const PropertyDetails: React.FC<Props> = ({
  property,
  isInAffiliateShop,
  role,
}) => {
  const receiptDownloaderRef = useRef<ReceiptDownloaderRef>(null);
  const { user, token } = useUser();

  // Derived state
  const canViewPurchases =
    user?.id === property.userId ||
    user?.role === "admin" ||
    user?.role === "affiliate";

  const shouldShowBuyerButtons =
    user?.role === USER_ROLE.BUYER ||
    (user?.role &&
      SELLER_ROLES.includes(user.role as any) &&
      user.id !== property.userId);

  const { data: purchasesData, isLoading: loadingPurchases } = useQuery({
    queryKey: ["property-purchases", property.id],
    queryFn: () => fetchPropertyPurchases(token || "", property.id),
    enabled: !!token && canViewPurchases && property.availability === "sold",
  });

  const purchases = purchasesData?.data?.purchases || [];

  const handleDownloadReceipt = (transactionReference: string) => {
    receiptDownloaderRef.current?.downloadReceipt(transactionReference);
  };

  const getRoleButtons = () => {
    const baseProps = { user, token, property };

    const buttonConfig = {
      [USER_ROLE.LANDLORD]: shouldShowBuyerButtons ? (
        <BuyerButtons {...baseProps} />
      ) : (
        <SellerButtons {...baseProps} />
      ),
      [USER_ROLE.DEVELOPER]: shouldShowBuyerButtons ? (
        <BuyerButtons {...baseProps} />
      ) : (
        <SellerButtons {...baseProps} />
      ),
      [USER_ROLE.LAWYER]: shouldShowBuyerButtons ? (
        <BuyerButtons {...baseProps} />
      ) : (
        <SellerButtons {...baseProps} />
      ),
      [USER_ROLE.BUYER]: <BuyerButtons {...baseProps} />,
      [USER_ROLE.AFFILIATE]: (
        <AffiliateButtons
          propertyId={property.id}
          property={property}
          user={user}
          isInAffiliateShop={isInAffiliateShop}
        />
      ),
      [USER_ROLE.ADMIN]: <AdminButtons property={property} />,
      default: <PreviewButtons />,
    };

    return buttonConfig[user?.role as IUserRole] || buttonConfig.default;
  };

  // Guest view
  if (!user) {
    return (
      <div>
        <PropertyHeader property={property} />
        <PropertyFeatures property={property} />
        <div className="mb-6">
          <p>{property.description}</p>
        </div>
        <GuestButtons property={property} />
      </div>
    );
  }

  return (
    <div>
      <PropertyHeader property={property} />
      <PropertyFeatures property={property} />

      {/* Property Description */}
      {property.description && (
        <div className="mb-6">
          <p className="text-sm text-gray-700 whitespace-pre-line">
            {property.description}
          </p>
        </div>
      )}

      {/* Property Status */}
      {property.userId === user.id && (
        <div className="mb-6">
          <p className="text-sm text-greyBody">
            Property Status:{" "}
            <span className="font-bold">{property.status}</span>
          </p>
        </div>
      )}

      {/* Rejection Reason */}
      {property.userId === user.id &&
        property.status === "rejected" &&
        property.meta && (
          <div className="mb-6">
            <p className="text-sm text-greyBody">
              Reject Reason:{" "}
              <span className="font-bold">
                {JSON.parse(property.meta).rejectedReason}
              </span>
            </p>
          </div>
        )}

      {/* Seller Information */}
      {property.user && <SellerInfo property={property} />}

      {/* Purchase Information */}
      {property.availability === "sold" && purchases.length > 0 && (
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <h3 className="text-sm font-medium text-blue-900 mb-3">
            {user.id === property.userId
              ? "Buyer Information"
              : "Purchase Information"}
          </h3>
          {purchases.map((purchase) => (
            <PurchaseInfo
              key={purchase.id}
              purchase={purchase}
              onDownloadReceipt={handleDownloadReceipt}
              isOwner={user.id === property.userId}
            />
          ))}
          {loadingPurchases && (
            <div className="text-center py-4">
              <p className="text-sm text-gray-500">
                Loading purchase information...
              </p>
            </div>
          )}
        </div>
      )}

      {/* Role-specific buttons */}
      {getRoleButtons()}

      {/* Receipt Downloader */}
      <ReceiptDownloader
        ref={receiptDownloaderRef}
        property={property}
        purchase={purchases?.[0]}
      />
    </div>
  );
};

export default PropertyDetails;
