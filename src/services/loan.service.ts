import { $requestWithToken } from "@/api/general";
import { IApiResponse, IFetchOptions } from "@/interface/general";
import { buildNextTags } from "@/lib/cacheTags";
import { IBankInfo, IGuarantorInfo, ILandlordInfo, ILoanDetails, IOfficeInfo, IPersonalInfo } from "@/store/state/loanStore";
import { ILoan, ILoanFile, IOngoingLoanDraftResponse } from "@/interface/loan";
import { safeServiceCall } from "@/lib/safeService";

// export interface ILoanStep1Data {
//   loanId: string | number;
//   status: string;
//   amount: string;
//   duration: string;
// }

// export interface ILoanStep2Data {
//   bankName: string;
//   averageSalary: string;
//   salaryAccountNumber: string;
//   nin: string;
//   bvn: string;
// }

export interface ILoanStep3Data {
  officeName: string;
  employerName: string;
  positionInOffice: string;
  officeContact: string;
  officeAddress: string;
}




export type LoanStepResponse = {
  "1": IPersonalInfo;
  "2": IBankInfo & {
    employment?: IOfficeInfo | null;
    bankStatementFiles?: ILoanFile[];
  };
  "3": IOfficeInfo;
  "4": ILoanDetails;
  "5": ILandlordInfo;
  "6": IGuarantorInfo;
}

export interface IUserLoansResponse {
  loans: {
    data: ILoan[];
    meta: {
      total: number;
      perPage: number;
      currentPage: number;
      lastPage: number;
      firstPage: number;
      firstPageUrl: string;
      lastPageUrl: string;
      nextPageUrl: string | null;
      previousPageUrl: string | null;
    };
  };
  stats: {
    totalLoans: number;
    totalAmount: number;
    approvedAmount: number;
    disbursedAmount?: number;
    overdueAmount?: number;
    completedAmount?: number;
    pendingAmount: number;
    rejectedAmount: number;
    activeLoanRepaidAmount?: number;
    repaidLoan?: {
      totalRepayments: number;
      totalRepaidAmount: number;
      totalPrincipalRepaid: number;
      totalInterestRepaid: number;
      averageRepaymentAmount: number;
    };
  };
}

export const getUserLoans = async (
  token: string,
  options?: IFetchOptions
): Promise<IApiResponse<IUserLoansResponse> | null> => {
  return safeServiceCall(async () => {
    const nextConfig = options?.next
      ? buildNextTags(["user-loans"], options)
      : undefined;

    const response = await $requestWithToken.get<IUserLoansResponse>(
      `/loans/me`,
      token,
      options?.cache ?? "no-cache",
      nextConfig
    );
    return response;
  });
};

export const getOngoingLoanRequest = async (
  token: string
): Promise<IApiResponse<IOngoingLoanDraftResponse> | null> => {
  return safeServiceCall(async () => {
    return await $requestWithToken.get<IOngoingLoanDraftResponse>(
      `/loans/request/ongoing`,
      token,
      "no-cache"
    );
  });
};

export const takeLoanApi = async ({
  formData,
  token,
  step,
}: {
  formData: FormData;
  token: string;
  step: keyof LoanStepResponse;
}): Promise<IApiResponse<LoanStepResponse[typeof step]> | null> => {
  try {
    const response = await $requestWithToken.postFormData<LoanStepResponse[typeof step]>(
      `/loans/request?step=${step}`,
      token,
      formData
    );

    return response;
  } catch (error) {
    throw error;
  }
};

export const getLoanById = async (
  loanId: string,
  token: string,
  options?: IFetchOptions
): Promise<IApiResponse<ILoan> | null> => {
  return safeServiceCall(async () => {
    const nextConfig = options?.next
      ? buildNextTags([`loan-${loanId}`], options)
      : undefined;

    const response = await $requestWithToken.get<ILoan>(
      `/loans/${loanId}`,
      token,
      options?.cache ?? "no-cache",
      nextConfig
    );
    return response;
  });
};

export interface ILoanRepaymentEndpointData {
  loan: {
    id: string;
    loanAmount: number;
    interestRate: number;
    loanDuration: string;
    loanStatus: string;
    disbursementDate: string;
    expectedEndDate: string;
    isOverdue: boolean;
  };
  repaymentDetails: {
    totalAmountDue: number;
    totalPaid: number;
    outstandingPrincipal: number;
    outstandingInterest: number;
    penaltyAmount: number;
    totalOutstanding: number;
    monthlyPayment: number;
  };
  repaymentHistory: Array<{
    id: string;
    amount: number;
    type: string;
    status: string;
    paymentMethod: string;
    paymentReference: string;
    repaymentDate?: string;
    createdAt: string;
  }>;
}

export const getLoanRepaymentDetails = async (
  loanId: string,
  token: string
): Promise<IApiResponse<ILoanRepaymentEndpointData> | null> => {
  return safeServiceCall(async () => {
    return await $requestWithToken.get<ILoanRepaymentEndpointData>(
      `/loans/${loanId}/repayment-details`,
      token,
      "no-cache"
    );
  });
};
