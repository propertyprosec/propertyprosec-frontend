"use client";

import React, { useRef } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { PROFILE_ROUTE } from "@/constants/routes";
import { useQuery } from "@tanstack/react-query";
import { useUser } from "@/hooks/useUser";
import { USER_ROLE } from "@/constants/user";
import { IProperty, IPropertyMeta, parsePropertyMeta } from "@/interface/property";
import { IUserRole } from "@/interface/user";
import { formatPrice } from "@/lib/payment";
import { fetchPropertyPurchases } from "@/services/admin.service";
import {
  formatPropertyOptionLabel,
  formatPropertyPricePeriod,
  isCommercialPropertyType,
  isLandPropertyType,
  PROPERTY_CONDITION_OPTIONS,
  PROPERTY_FURNISHING_OPTIONS,
} from "@/store/data/property";
import {
  Car,
  Check,
  ChevronRight,
  FileCheck2,
  Maximize2,
  Moon,
  Sofa,
  Sparkles,
  Users,
} from "lucide-react";
import BathIcon from "../icons/Bath";
import BedIcon from "../icons/Bed";
import ToiletIcon from "../icons/Toilet";
import PropertyFeature from "./PropertyFeature";
import CustomButton from "../buttons/CustomButton";
import { getInitials } from "@/lib/user";
import PropertyJourneyTracker from "./PropertyJourneyTracker";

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

const PropertyHeader: React.FC<{
  property: IProperty;
  meta: IPropertyMeta;
}> = ({ property, meta }) => {
  const fullLocation = [
    property.street,
    property.address,
    (property as any)?.city?.name,
    property?.state?.name,
  ]
    .filter(Boolean)
    .join(", ");

  const isAvailable = property.availability === "available";
  const pricePeriod = formatPropertyPricePeriod(
    property.append,
    property.category?.name
  );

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

      <div className="p-4 rounded-xl bg-gray-50 border border-gray-200/80 space-y-2.5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-gray-500 mb-0.5">
              Listing Price
            </p>
            <p className="text-2xl font-bold text-primary tracking-tight">
              {formatPrice(property.price, property.currency)}
              {pricePeriod && (
                <span className="text-sm font-normal text-gray-500 ml-1">
                  {pricePeriod}
                </span>
              )}
            </p>
          </div>
          {meta.negotiable && (
            <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Negotiable
            </span>
          )}
        </div>

        {(meta.serviceCharge || meta.cautionFee) && (
          <div className="pt-2.5 border-t border-gray-200/80 flex flex-wrap gap-x-5 gap-y-1 text-xs text-gray-600">
            {meta.serviceCharge ? (
              <span>
                Service Charge:{" "}
                <strong className="text-gray-900">
                  {formatPrice(meta.serviceCharge, property.currency)}
                </strong>
              </span>
            ) : null}
            {meta.cautionFee ? (
              <span>
                Caution Deposit:{" "}
                <strong className="text-gray-900">
                  {formatPrice(meta.cautionFee, property.currency)}
                </strong>
              </span>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
};

const PropertyFeatures: React.FC<{
  property: IProperty;
  meta: IPropertyMeta;
}> = ({ property, meta }) => {
  const isLand = isLandPropertyType(property.type);
  const isCommercial = isCommercialPropertyType(property.type);

  const items: { icon: React.ReactNode; value: string }[] = [];

  if (!isLand) {
    if (!isCommercial || Number(property.bedrooms || 0) > 0) {
      items.push({
        icon: <BedIcon />,
        value: `${property.bedrooms ?? 0} Beds`,
      });
    }
    if (!isCommercial || Number(property.bathrooms || 0) > 0) {
      items.push({
        icon: <BathIcon />,
        value: `${property.bathrooms ?? 0} Baths`,
      });
    }
    items.push({
      icon: <ToiletIcon />,
      value: `${property.toilets ?? 0} Toilets`,
    });
  }

  if (meta.size) {
    items.push({
      icon: <Maximize2 className="w-4 h-4 text-gray-500 shrink-0" />,
      value: `${meta.size} ${meta.sizeUnit || "sqm"}`,
    });
  }

  if (meta.titleDocument) {
    items.push({
      icon: <FileCheck2 className="w-4 h-4 text-gray-500 shrink-0" />,
      value: meta.titleDocument,
    });
  }

  if (meta.furnishing) {
    items.push({
      icon: <Sofa className="w-4 h-4 text-gray-500 shrink-0" />,
      value: formatPropertyOptionLabel(
        meta.furnishing,
        PROPERTY_FURNISHING_OPTIONS
      ),
    });
  }

  if (meta.propertyCondition) {
    items.push({
      icon: <Sparkles className="w-4 h-4 text-gray-500 shrink-0" />,
      value: formatPropertyOptionLabel(
        meta.propertyCondition,
        PROPERTY_CONDITION_OPTIONS
      ),
    });
  }

  if (meta.parkingSpaces && Number(meta.parkingSpaces) > 0) {
    items.push({
      icon: <Car className="w-4 h-4 text-gray-500 shrink-0" />,
      value: `${meta.parkingSpaces} Parking`,
    });
  }

  if (meta.minNights) {
    items.push({
      icon: <Moon className="w-4 h-4 text-gray-500 shrink-0" />,
      value: `Min ${meta.minNights} Night(s)`,
    });
  }

  if (meta.maxGuests) {
    items.push({
      icon: <Users className="w-4 h-4 text-gray-500 shrink-0" />,
      value: `Max ${meta.maxGuests} Guests`,
    });
  }

  if (items.length === 0) return null;

  return (
    <div className="my-5 grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded-xl border border-gray-200 bg-white text-xs text-gray-600">
      {items.map((item, idx) => (
        <PropertyFeature key={idx} icon={item.icon} value={item.value} />
      ))}
    </div>
  );
};

const PropertyAmenities: React.FC<{ meta: IPropertyMeta }> = ({ meta }) => {
  if (!Array.isArray(meta.amenities) || meta.amenities.length === 0) {
    return null;
  }

  return (
    <div className="mb-6">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2.5">
        Amenities & Features
      </h3>
      <div className="flex flex-wrap gap-2">
        {meta.amenities.map((amenity) => (
          <span
            key={amenity}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-gray-50 border border-gray-200 text-gray-700"
          >
            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>{amenity}</span>
          </span>
        ))}
      </div>
    </div>
  );
};

const SellerInfo: React.FC<{ property: IProperty }> = ({ property }) => {
  const userId = property.user?.id || property.userId;
  const content = (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center space-x-3 min-w-0">
        <div className="w-9 h-9 bg-primary/10 text-primary rounded-full flex items-center justify-center text-xs font-bold shrink-0">
          {getInitials(property.user.fullName)}
        </div>
        <div className="min-w-0">
          <p className="text-sm text-gray-900 font-semibold truncate">
            {property.user.fullName}
          </p>
          <p className="text-xs text-gray-500 capitalize">
            {property.user.role || "Verified Lister"}
          </p>
        </div>
      </div>
      {userId && (
        <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-primary transition-colors shrink-0" />
      )}
    </div>
  );

  if (userId) {
    return (
      <Link
        href={`${PROFILE_ROUTE}/${userId}`}
        className="group block mb-6 p-4 bg-gray-50 border border-gray-200/80 rounded-xl hover:border-primary/40 hover:bg-gray-100/70 transition-colors"
      >
        <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2.5">
          Listed By
        </h3>
        {content}
      </Link>
    );
  }

  return (
    <div className="mb-6 p-4 bg-gray-50 border border-gray-200/80 rounded-xl">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2.5">
        Listed By
      </h3>
      {content}
    </div>
  );
};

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
  const parsedMeta = parsePropertyMeta(property.meta);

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
        <PropertyHeader property={property} meta={parsedMeta} />
        <PropertyFeatures property={property} meta={parsedMeta} />
        <div className="mb-6">
          <p className="text-sm text-gray-700 whitespace-pre-line">
            {property.description}
          </p>
        </div>
        <PropertyAmenities meta={parsedMeta} />
        <PropertyJourneyTracker property={property} />
        <GuestButtons property={property} />
      </div>
    );
  }

  return (
    <div>
      <PropertyHeader property={property} meta={parsedMeta} />
      <PropertyFeatures property={property} meta={parsedMeta} />

      {/* Property Description */}
      {property.description && (
        <div className="mb-6">
          <p className="text-sm text-gray-700 whitespace-pre-line">
            {property.description}
          </p>
        </div>
      )}

      <PropertyAmenities meta={parsedMeta} />

      {/* Property Status */}
      {property.userId === user.id && (
        <div className="mb-6 rounded-xl border border-gray-200/80 bg-white p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
              Listing Status
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                property.status === "published"
                  ? "bg-emerald-50 text-emerald-700"
                  : property.status === "pending"
                    ? "bg-amber-50 text-amber-700"
                    : property.status === "rejected"
                      ? "bg-red-50 text-red-700"
                      : "bg-gray-100 text-gray-600"
              }`}
            >
              {property.status}
            </span>
          </div>
          {property.status === "rejected" && parsedMeta.rejectedReason && (
            <div className="mt-3 rounded-lg bg-red-50/70 px-3 py-2 text-xs text-red-800">
              <span className="font-semibold">Reject reason: </span>
              {parsedMeta.rejectedReason}
            </div>
          )}
        </div>
      )}

      {/* Journey & Monetization Tracker */}
      <PropertyJourneyTracker property={property} purchases={purchases} />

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
