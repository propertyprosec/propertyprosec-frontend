import { $requestWithoutToken, $requestWithToken } from "@/api/general";
import { IMeta } from "@/interface/general";
import { safeServiceCall } from "@/lib/safeService";

export type CoInvestmentProjectStatus =
  | "PENDING_REVIEW"
  | "OPEN"
  | "PAUSED"
  | "FUNDED"
  | "ACTIVE"
  | "CLOSED"
  | "CANCELLED"
  | "REJECTED";

export type CoInvestmentShareStatus = "PENDING" | "ACTIVE" | "EXITED";

export type CoInvestmentDevelopmentStage =
  | "COMPLETED"
  | "UNDER_CONSTRUCTION"
  | "OFF_PLAN"
  | "LAND";

export type CoInvestmentReturnType =
  | "CAPITAL_APPRECIATION"
  | "RENTAL_INCOME"
  | "HYBRID";

export type CoInvestmentRoiBasis = "ANNUALIZED" | "TOTAL_PERIOD";

export type CoInvestmentPayoutFrequency =
  | "MONTHLY"
  | "QUARTERLY"
  | "ANNUALLY"
  | "AT_MATURITY";

export type CoInvestmentLegalStructure =
  | "SPV_SHAREHOLDING"
  | "DEED_OF_CO_OWNERSHIP"
  | "TRUSTEE_MANAGED";

export interface ICoInvestmentDocument {
  id: string;
  label: string;
  category:
    | "title_doc"
    | "survey_plan"
    | "valuation_report"
    | "building_permit"
    | "brochure"
    | "co_ownership_agreement";
  fileUrl: string;
  fileName?: string;
  visibility: "public" | "admin_only";
}

export interface ICoInvestmentVerificationSummary {
  titleVerified: boolean;
  titleDocumentType: string | null;
  hasTitleDoc: boolean;
  hasSurveyPlan: boolean;
  hasValuationReport: boolean;
  hasBuildingPermit: boolean;
}

export interface ICoInvestmentShare {
  id: string;
  projectId: string;
  investorId: string;
  slots: number;
  amountPaid?: number;
  ownershipPercent: number;
  paymentReference?: string | null;
  status: CoInvestmentShareStatus;
  createdAt: string;
  project?: ICoInvestmentProject;
  investor?: {
    id: string;
    fullName?: string;
    avatarUrl?: string | null;
  };
}

export interface ICoInvestmentProject {
  id: string;
  propertyId?: string | null;
  createdBy: string;
  title: string;
  description: string;
  location: string;
  currency: string;
  targetAmount: number;
  amountRaised: number;
  totalSlots: number;
  availableSlots: number;
  pricePerSlot: number;
  expectedRoiPercent?: number | null;
  holdingPeriodMonths?: number | null;
  status: CoInvestmentProjectStatus;
  imageUrl?: string | null;

  // Extended due-diligence & investor disclosure fields
  propertyType?: string | null;
  developmentStage?: CoInvestmentDevelopmentStage | null;
  fullAddress?: string | null;
  propertyValuation?: number | null;
  vendorEquityPercent?: number | null;
  returnType?: CoInvestmentReturnType | null;
  roiBasis?: CoInvestmentRoiBasis | null;
  payoutFrequency?: CoInvestmentPayoutFrequency | null;
  minSlotsPerInvestor?: number;
  maxSlotsPerInvestor?: number | null;
  fundingDeadline?: string | null;
  minimumFundingRule?: "ALL_OR_NOTHING" | "FLEXIBLE" | null;
  managementFeePercent?: number | null;
  legalStructure?: CoInvestmentLegalStructure | null;
  exitStrategy?: string | null;
  riskDisclosure?: string | null;
  titleDocumentType?: string | null;
  titleVerified?: boolean;
  reviewNote?: string | null;
  galleryUrls?: string[] | null;
  documents?: ICoInvestmentDocument[] | null;
  verificationSummary?: ICoInvestmentVerificationSummary;

  createdAt: string;
  creator?: {
    id: string;
    fullName?: string;
    email?: string;
    role?: string;
  };
  property?: {
    id: string;
    title?: string;
    address?: string;
    defaultImageUrl?: string;
    type?: string;
    bedrooms?: number;
    bathrooms?: number;
    toilets?: number;
    price?: number;
    files?: Array<{
      id: string;
      fileUrl: string;
      fileType: string;
    }>;
  } | null;
  shares?: ICoInvestmentShare[];
}

export interface ICoInvestmentsListResponse {
  data: ICoInvestmentProject[];
  meta: IMeta;
}

export interface IMyCoInvestmentsResponse {
  shares: ICoInvestmentShare[];
  createdProjects: ICoInvestmentProject[];
}

export const fetchCoInvestments = async (params?: {
  status?: string;
  page?: number;
  limit?: number;
}) => {
  return safeServiceCall(async () => {
    const query = new URLSearchParams();
    if (params?.status && params.status !== "ALL") {
      query.append("status", params.status);
    }
    if (params?.page) query.append("page", String(params.page));
    if (params?.limit) query.append("limit", String(params.limit));

    const url = `/co-investments${query.toString() ? `?${query.toString()}` : ""}`;
    return $requestWithoutToken.get<ICoInvestmentsListResponse>(url, "no-cache");
  });
};

export const fetchCoInvestmentById = async (id: string, token?: string) => {
  return safeServiceCall(async () => {
    if (token) {
      return $requestWithToken.get<ICoInvestmentProject>(
        `/co-investments/${id}`,
        token,
        "no-cache"
      );
    }
    return $requestWithoutToken.get<ICoInvestmentProject>(
      `/co-investments/${id}`,
      "no-cache"
    );
  });
};

export const fetchMyCoInvestments = async (token: string) => {
  return safeServiceCall(async () => {
    return $requestWithToken.get<IMyCoInvestmentsResponse>(
      "/co-investments/me",
      token,
      "no-cache"
    );
  });
};

export const createCoInvestmentProject = async (
  token: string,
  payload: FormData | Record<string, any>
) => {
  if (typeof FormData !== "undefined" && payload instanceof FormData) {
    return $requestWithToken.postFormData<ICoInvestmentProject>(
      "/co-investments",
      token,
      payload
    );
  }
  return $requestWithToken.post<ICoInvestmentProject>(
    "/co-investments",
    token,
    payload
  );
};

export const investInProject = async (
  token: string,
  projectId: string,
  payload: {
    slots: number;
    paymentReference?: string;
  }
) => {
  return $requestWithToken.post<{
    share: ICoInvestmentShare;
    project: ICoInvestmentProject;
  }>(`/co-investments/${projectId}/invest`, token, payload);
};
