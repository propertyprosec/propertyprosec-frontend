import { $requestWithoutToken, $requestWithToken } from "@/api/general";
import { IMeta } from "@/interface/general";
import { safeServiceCall } from "@/lib/safeService";

export type CoInvestmentProjectStatus = "OPEN" | "FUNDED" | "ACTIVE" | "CLOSED";
export type CoInvestmentShareStatus = "PENDING" | "ACTIVE" | "EXITED";

export interface ICoInvestmentShare {
  id: string;
  projectId: string;
  investorId: string;
  slots: number;
  amountPaid: number;
  ownershipPercent: number;
  paymentReference?: string | null;
  status: CoInvestmentShareStatus;
  createdAt: string;
  project?: ICoInvestmentProject;
  investor?: {
    id: string;
    fullName?: string;
    email?: string;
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
  createdAt: string;
  creator?: {
    id: string;
    fullName?: string;
    email?: string;
    role?: string;
  };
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
  payload: {
    title: string;
    description: string;
    location: string;
    targetAmount: number;
    totalSlots: number;
    expectedRoiPercent?: number;
    holdingPeriodMonths?: number;
    propertyId?: string;
    currency?: string;
    imageUrl?: string;
  }
) => {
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
