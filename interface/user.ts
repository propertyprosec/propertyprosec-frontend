import { IProfileFileInterface } from "./file";
import { IProduct } from "./product";
import { Subscription } from "./payment";
import { IProperty } from "./property";

export type IUserRole =
  | "landlord"
  | "buyer"
  | "affiliate"
  | "developer"
  | "lawyer"
  | "admin"

export const IUserRoleEnum = [
  "landlord",
  "buyer",
  "affiliate",
  "developer",
  "lawyer",
  "admin",
] as const;

export interface AuthorizeResponse {
  authorized: boolean;
  isEmailVerified: boolean;
  message?: string;
  email?: string;
  name?: string;
  role?: string;
  avatar?: string;
  token?: string;
  shouldCompleteProfile?: boolean;
  referrerCode?: string;
}

type IAuthProvider = "email" | "google" | "facebook" | "twitter" | "other";

export interface IUser {
  id: string;
  stateOfResidence: string;
  cityOfResidence: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  hasCompletedProfile: boolean;
  hasCompletedRegistration: boolean;
  authProvider: IAuthProvider;
  role: IUserRole;
  avatarUrl?: string;
  homeAddress?: string;
  password: string;
  emailVerified: boolean;
  isVerified?: boolean;
  slug: string;
  religion?: string;
  nextOfKinName?: string;

  stateOfOrigin?: string;
  nationality?: string;

  businessName?: string;
  businessAddress?: string;
  businessRegNo?: string;

  bankName?: string;
  bankAccountNumber?: string;
  bankAccountName?: string;
  phoneUpdatedAt?: string | null;
  bankUpdatedAt?: string | null;
  monthlySalary?: number;

  bvn?: string;
  nin?: string;

  properties?: IProperty[];
  products?: IProduct[];
  propertyAccessRequests: IProperty[];

  profileFiles: IProfileFileInterface[];

  token?: string;
  buyerApproved: boolean;
  adminRole?: "super_admin" | "finance_admin" | "moderator" | string | null;
  adminPermissions?: string | null;
  resolvedAdminRole?: "super_admin" | "finance_admin" | "moderator" | null;
  resolvedAdminPermissions?: string[];

  subscriptionId: string | null;
  subscriptionStatus: IStatus | null;
  subscriptionStartDate: string | null;
  subscriptionEndDate: string | null;

  meta?: string;
  createdAt: string;
  updatedAt: string;

  subscription?: Subscription
  uploadLimits?: {
    propertyCount: number
    productCount: number
    postLimit: number | null
    canUploadVideo: boolean
  }
}

export interface InspectionDetail {
  id: string
  userId: string
  propertyId: string
  inspectionAmount: number
  inspectionStatus: 'PENDING' | 'COMPLETED'
  inspectionReport: string
  name: string
  email: string
  phoneNumber: string
  inspectionDate: string
  meta?: string
  createdAt: string
  updatedAt: string
}

export type IStatus = "active" | "inactive"