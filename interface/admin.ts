import { IMeta } from "./general";
import { Plan, Transaction } from "./payment";
import { IUser, IUserRole } from "./user";

export type AdminSubRole = "super_admin" | "finance_admin" | "moderator";

export type AdminPermission =
  | "overview.view"
  | "plans.manage"
  | "subscriptions.manage"
  | "categories.manage"
  | "settings.manage"
  | "listings.manage"
  | "front_page.manage"
  | "inspections.manage"
  | "loans.manage"
  | "orders.manage"
  | "withdrawals.manage"
  | "invoices.manage"
  | "co_investments.manage"
  | "users.manage"
  | "admins.manage"
  | "audit_logs.view";

export type PropertyChannel = "house_sale" | "land_sale" | "rent" | "product";

export interface IChannelEscrowRule {
  vatRate: number;
  platformFeeRate: number;
  affiliateRate: number;
  deliveryDays: number;
  feedbackDays: number;
}

export interface IInspectionSettings {
  defaultFeeNgn: number;
  categoryOverrides: Record<string, number>;
}

export interface IEscrowSettings {
  channels: Record<PropertyChannel, IChannelEscrowRule>;
}

export interface ICommissionSettings {
  saleRate: number;
  rentShortletRate: number;
  productRate: number;
  categoryOverrides: Record<string, number>;
}

export interface ILoanSettings {
  simplifiedMode: boolean;
  disbursementTarget: "applicant" | "landlord";
  interestRatePercent: number;
  penaltyRatePercent: number;
  minAmount: number;
  maxAmount: number;
  allowedAmounts: string[];
  allowedDurations: string[];
}

export interface IBankDetailsSettings {
  bankName: string;
  accountNumber: string;
  accountName: string;
}

export interface IPropertyCatalogSettings {
  propertyTypes: string[];
  landPropertyTypes: string[];
  commercialPropertyTypes: string[];
  propertyAmenities: string[];
  landAmenities: string[];
  titleDocuments: Array<{ label: string; value: string }>;
}

export interface IAllPlatformSettings {
  inspection: IInspectionSettings;
  escrow: IEscrowSettings;
  commissions: ICommissionSettings;
  loans: ILoanSettings;
  bank_details: IBankDetailsSettings;
  property_catalog: IPropertyCatalogSettings;
}

export type PlatformSettingSection = keyof IAllPlatformSettings;

export interface IPublicPlatformConfig {
  inspection: IInspectionSettings;
  escrow: IEscrowSettings;
  commissions: ICommissionSettings;
  loans: ILoanSettings;
  bankDetails: IBankDetailsSettings;
  propertyCatalog: IPropertyCatalogSettings;
  planDurations: number[];
}

export interface IAdminPlan extends Plan {
  order: number;
  description?: string | null;
  postLimit?: number | null;
  rankPriority: number;
  frontPageEligible: boolean;
  allowVideo: boolean;
  isPopular: boolean;
  isActive: boolean;
  totalSubscribers?: number;
  activeSubscribers?: number;
}

export interface IAdminSubcategoryItem {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description?: string | null;
  status: "active" | "inactive";
  sortOrder: number;
  listingCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface IAdminCategoryItem {
  id: string;
  name: string;
  slug: string;
  type: "property" | "product";
  description?: string | null;
  status: "active" | "inactive";
  sortOrder: number;
  affiliateCommissionRate?: number | null;
  escrowPlatformFeeRate?: number | null;
  inspectionFee?: number | null;
  propertyCount: number;
  productCount: number;
  totalListings: number;
  subcategories: IAdminSubcategoryItem[];
  createdAt: string;
  updatedAt: string;
}

export interface IAuditLogEntry {
  id: string;
  adminId: string | null;
  adminEmail: string | null;
  action: string;
  entityType: string | null;
  entityId: string | null;
  summary: string | null;
  beforeState?: Record<string, any> | null;
  afterState?: Record<string, any> | null;
  ipAddress?: string | null;
  createdAt: string;
  admin?: {
    id: string;
    fullName: string;
    email: string;
    adminRole?: string | null;
  } | null;
}

export interface IAdminOverviewData {
  kpis: {
    users: {
      total: number;
      activeSubscribers: number;
      newLast30Days: number;
      byRole: Record<string, number>;
    };
    listings: {
      totalProperties: number;
      publishedProperties: number;
      pendingProperties: number;
      totalProducts: number;
      publishedProducts: number;
      pendingProducts: number;
    };
    financials: {
      totalVerifiedVolume: number;
      volumeLast30Days: number;
      subscriptionRevenue: number;
      inspectionRevenue: number;
      escrowNetPlatformRevenue: number;
      escrowHeldAmount: number;
      activeEscrowOrders: number;
    };
    loansAndInvestments: {
      totalLoans: number;
      pendingLoans: number;
      approvedAwaitingDisbursement: number;
      activeDisbursedLoans: number;
      overdueLoans: number;
      openCoInvestments: number;
      pendingCoInvestments?: number;
      coInvestmentRaised: number;
    };
  };
  needsAttention: {
    pendingProperties: number;
    pendingProducts: number;
    pendingBuyerApprovals: number;
    disputedOrders: number;
    pendingLoans: number;
    pendingInspections: number;
    pendingWithdrawals: number;
    pendingWithdrawalAmount: number;
    pendingInvoices: number;
    totalUnverifiedInvoices: number;
    pendingCoInvestments?: number;
    totalActionItems: number;
  };
  monthlyTrends: Array<{
    month: string;
    label: string;
    revenue: number;
    signups: number;
  }>;
  recentTransactions: Array<
    Transaction & {
      transactionType?: string;
      user?: {
        id: string;
        fullName: string;
        email: string;
        role: IUserRole;
      };
    }
  >;
  recentAuditLogs: IAuditLogEntry[];
  currentAdmin?: {
    id: string;
    adminRole: AdminSubRole | null;
    permissions: AdminPermission[];
  };
  generatedAt: string;
}

export interface IAffiliateWithdrawalItem {
  id: string;
  userId: string;
  reference: string;
  amount: number;
  actualAmount: number;
  currency: string;
  status: string;
  narration?: string;
  createdAt: string;
  user?: {
    id: string;
    fullName: string;
    email: string;
    phoneNumber?: string;
    bankName?: string;
    bankAccountNumber?: string;
    bankAccountName?: string;
  };
  payoutDetails?: {
    bankName?: string;
    accountNumber?: string;
    accountName?: string;
    transferReference?: string | null;
    note?: string | null;
  };
}

export interface IWithdrawalsResponse {
  withdrawals: IAffiliateWithdrawalItem[];
  meta?: IMeta;
  statistics: {
    pendingCount: number;
    pendingAmount: number;
    paidCount: number;
    paidAmount: number;
    rejectedCount: number;
  };
}

export interface IAdminInvoiceItem {
  id: string;
  userId: string;
  paymentId: string;
  amount: number;
  vat: number;
  discount?: number;
  isVerified: boolean;
  verifiedBy?: string | null;
  verifiedAt?: string | null;
  dueDate: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  createdAt: string;
  parsedMeta?: {
    proofUrl?: string;
    proofSubmittedAt?: string;
    [key: string]: any;
  };
  user?: {
    id: string;
    fullName: string;
    email: string;
    phoneNumber?: string;
  };
}

export interface IAdminLocationCity {
  id: number;
  name: string;
  stateId: number;
  stateCode?: string | null;
  countryId: number;
  countryCode?: string;
  countryName?: string;
  type?: string | null;
  code?: string | null;
  latitude?: string | null;
  longitude?: string | null;
  meta?: string | null;
  propertyCount: number;
  productCount: number;
  totalListings: number;
  createdAt: string;
  updatedAt: string;
}

export interface IAdminLocationState {
  id: number;
  name: string;
  stateCode?: string | null;
  countryId: number;
  latitude?: string | null;
  longitude?: string | null;
  meta?: string | null;
  propertyCount: number;
  productCount: number;
  totalListings: number;
  cityCount: number;
  cities: IAdminLocationCity[];
  createdAt: string;
  updatedAt: string;
}

export interface IAdminLocationCountry {
  id: number;
  name: string;
  iso?: string;
  emoji?: string;
}

export interface IAdminLocationsResponse {
  countries: IAdminLocationCountry[];
  states: IAdminLocationState[];
}
