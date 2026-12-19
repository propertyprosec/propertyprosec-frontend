import { USER_ROLE } from "@/constants/user";
import { IProfileFileCategory } from "@/interface/file";
import { IUser } from "@/interface/user";

export interface ProfileCompletionResult {
  percentage: number;
  completedCount: number;
  totalCount: number;
  missingFields: string[];
  isComplete: boolean;
}

interface ProfileRequirement {
  label: string;
  check: (user: Partial<IUser>) => boolean;
}

const hasText = (value?: string | null): boolean =>
  typeof value === "string" && value.trim().length > 0;

const hasFileCategory = (
  user: Partial<IUser>,
  category: IProfileFileCategory
): boolean =>
  Array.isArray(user.profileFiles) &&
  user.profileFiles.some((file) => file.fileCategory === category);

const BUYER_REQUIREMENTS: ProfileRequirement[] = [
  { label: "Full name", check: (u) => hasText(u.fullName) },
  { label: "Phone number", check: (u) => hasText(u.phoneNumber) },
  { label: "Nationality", check: (u) => hasText(u.nationality) },
  { label: "State of residence", check: (u) => hasText(u.stateOfResidence) },
  { label: "City of residence", check: (u) => hasText(u.cityOfResidence) },
  { label: "Home address", check: (u) => hasText(u.homeAddress) },
  {
    label: "Means of identification",
    check: (u) => hasFileCategory(u, "id_card"),
  },
  {
    label: "Profile photo",
    check: (u) => hasFileCategory(u, "profile_image"),
  },
];

const VENDOR_REQUIREMENTS: ProfileRequirement[] = [
  { label: "Full name", check: (u) => hasText(u.fullName) },
  { label: "Phone number", check: (u) => hasText(u.phoneNumber) },
  { label: "NIN", check: (u) => hasText(u.nin) },
  { label: "Nationality", check: (u) => hasText(u.nationality) },
  { label: "State of origin", check: (u) => hasText(u.stateOfOrigin) },
  { label: "State of residence", check: (u) => hasText(u.stateOfResidence) },
  { label: "City of residence", check: (u) => hasText(u.cityOfResidence) },
  { label: "Business name", check: (u) => hasText(u.businessName) },
  { label: "Business address", check: (u) => hasText(u.businessAddress) },
  { label: "Bank name", check: (u) => hasText(u.bankName) },
  { label: "Bank account number", check: (u) => hasText(u.bankAccountNumber) },
  { label: "Bank account name", check: (u) => hasText(u.bankAccountName) },
  {
    label: "Means of identification",
    check: (u) => hasFileCategory(u, "id_card"),
  },
  {
    label: "Profile photo",
    check: (u) => hasFileCategory(u, "profile_image"),
  },
];

export const isVendorRole = (role?: string | null): boolean =>
  role === USER_ROLE.LANDLORD ||
  role === USER_ROLE.DEVELOPER ||
  role === USER_ROLE.LAWYER;

export const isBuyerOrVendorRole = (role?: string | null): boolean =>
  role === USER_ROLE.BUYER || isVendorRole(role);

export const getProfileCompletion = (
  user?: Partial<IUser> | null
): ProfileCompletionResult => {
  if (!user || !isBuyerOrVendorRole(user.role)) {
    return {
      percentage: 100,
      completedCount: 0,
      totalCount: 0,
      missingFields: [],
      isComplete: true,
    };
  }

  const requirements =
    user.role === USER_ROLE.BUYER ? BUYER_REQUIREMENTS : VENDOR_REQUIREMENTS;

  const missingFields = requirements
    .filter((req) => !req.check(user))
    .map((req) => req.label);

  const totalCount = requirements.length;
  const completedCount = totalCount - missingFields.length;
  const percentage = Math.round((completedCount / totalCount) * 100);

  return {
    percentage,
    completedCount,
    totalCount,
    missingFields,
    isComplete: missingFields.length === 0,
  };
};
