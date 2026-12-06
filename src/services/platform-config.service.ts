import { $requestWithoutToken } from "@/api/general";
import { IPublicPlatformConfig } from "@/interface/admin";
import { LOAN_FLOW_CONFIG } from "@/constants/loanConfig";
import {
  COMMERCIAL_PROPERTY_TYPES,
  LAND_AMENITIES,
  LAND_PROPERTY_TYPES,
  PROPERTY_AMENITIES,
  PROPERTY_TITLE_DOCUMENTS,
  propertyTypes,
} from "@/store/data/property";
import { safeServiceCall } from "@/lib/safeService";

export const DEFAULT_PUBLIC_PLATFORM_CONFIG: IPublicPlatformConfig = {
  inspection: {
    defaultFeeNgn: 5000,
    categoryOverrides: {},
  },
  escrow: {
    channels: {
      house_sale: {
        vatRate: 0.075,
        platformFeeRate: 0.1,
        affiliateRate: 0.025,
        deliveryDays: 7,
        feedbackDays: 3,
      },
      land_sale: {
        vatRate: 0.075,
        platformFeeRate: 0.1,
        affiliateRate: 0.025,
        deliveryDays: 7,
        feedbackDays: 3,
      },
      rent: {
        vatRate: 0.075,
        platformFeeRate: 0.1,
        affiliateRate: 0.025,
        deliveryDays: 7,
        feedbackDays: 3,
      },
      product: {
        vatRate: 0.075,
        platformFeeRate: 0.1,
        affiliateRate: 0.025,
        deliveryDays: 7,
        feedbackDays: 3,
      },
    },
  },
  commissions: {
    saleRate: 0.025,
    rentShortletRate: 0.025,
    productRate: 0.025,
    categoryOverrides: {},
  },
  loans: {
    simplifiedMode: LOAN_FLOW_CONFIG.simplifiedMode,
    disbursementTarget: LOAN_FLOW_CONFIG.disbursementTarget,
    interestRatePercent: LOAN_FLOW_CONFIG.interestRatePercent,
    penaltyRatePercent: 2,
    minAmount: 10000,
    maxAmount: 200000,
    allowedAmounts: [...LOAN_FLOW_CONFIG.loanAmounts],
    allowedDurations: [...LOAN_FLOW_CONFIG.loanDurations],
  },
  bankDetails: {
    bankName: "Guaranty Trust Bank",
    accountNumber: "0589876543",
    accountName: "PropertySec Marketplace Ltd",
  },
  propertyCatalog: {
    propertyTypes: [...propertyTypes],
    landPropertyTypes: [...LAND_PROPERTY_TYPES],
    commercialPropertyTypes: [...COMMERCIAL_PROPERTY_TYPES],
    propertyAmenities: [...PROPERTY_AMENITIES],
    landAmenities: [...LAND_AMENITIES],
    titleDocuments: [...PROPERTY_TITLE_DOCUMENTS],
  },
  planDurations: [1, 3, 6],
};

export const fetchPublicPlatformConfig = async () => {
  return safeServiceCall(
    async () => {
      return await $requestWithoutToken.get<IPublicPlatformConfig>(
        "/config/public",
        "force-cache",
        { revalidate: 300, tags: ["platform-config"] }
      );
    },
    { data: DEFAULT_PUBLIC_PLATFORM_CONFIG }
  );
};
