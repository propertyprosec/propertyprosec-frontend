/**
 * Central reversible configuration for the frontend loan application flow.
 *
 * Keep `simplifiedMode` and `disbursementTarget` aligned with
 * `properties-backend/app/constants/loan_config.ts`.
 *
 * To revert to the original 6-step landlord-disbursement flow:
 * 1. Set `simplifiedMode` to `false`
 * 2. Set `disbursementTarget` to `"landlord"`
 * 3. Restore commented legacy fields marked with `// [REVERT_LEGACY_LOAN_FIELD]`
 *    in `LoanInfo.tsx`, `LoanBankInfo.tsx`, and `GuarantorInfo.tsx`
 */
export const LOAN_FLOW_CONFIG = {
  /** When true, collects only the core 3 steps (Loan Details, Bank & Income, Guarantor & Review). */
  simplifiedMode: true,

  /** Controls whether approved loans disburse directly to the applicant or to the landlord. */
  disbursementTarget: "applicant" as "applicant" | "landlord",

  interestRatePercent: 10,

  loanAmounts: [
    // [REVERT_LEGACY_LOAN_FIELD] Legacy micro-tiers kept commented for easy revert:
    // "1000",
    // "5000",
    "10000",
    "20000",
    "30000",
    "40000",
    "50000",
    "75000",
    "100000",
    "150000",
    "200000",
  ] as const,

  loanDurations: ["1 month", "3 months", "6 months", "12 months"] as const,

  reasonPresets: [
    "Rent renewal for current apartment",
    "New apartment rent deposit",
    "Caution, agency, or agreement fee",
    "Home utility or facility bills",
  ] as const,

  nigerianBanks: [
    "Access Bank",
    "Citibank Nigeria",
    "Ecobank Nigeria",
    "Fidelity Bank",
    "First Bank of Nigeria",
    "First City Monument Bank (FCMB)",
    "Globus Bank",
    "GTBank",
    "Jaiz Bank",
    "Keystone Bank",
    "Kuda Bank",
    "Moniepoint Microfinance Bank",
    "OPay",
    "PalmPay",
    "Polaris Bank",
    "Providus Bank",
    "Stanbic IBTC Bank",
    "Standard Chartered Bank",
    "Sterling Bank",
    "SunTrust Bank",
    "Titan Trust Bank",
    "Union Bank of Nigeria",
    "United Bank for Africa (UBA)",
    "Unity Bank",
    "Wema Bank",
    "Zenith Bank",
    "Other",
  ] as const,
} as const;

export interface ILoanWizardStep {
  urlStep: string;
  backendStep: "1" | "2" | "3" | "4" | "5" | "6";
  title: string;
  shortTitle: string;
}

export function getActiveLoanSteps(): ILoanWizardStep[] {
  if (LOAN_FLOW_CONFIG.simplifiedMode) {
    if (LOAN_FLOW_CONFIG.disbursementTarget === "landlord") {
      return [
        { urlStep: "1", backendStep: "1", title: "Loan Details", shortTitle: "Loan" },
        { urlStep: "2", backendStep: "2", title: "Bank & Income", shortTitle: "Bank" },
        { urlStep: "3", backendStep: "5", title: "Landlord Info", shortTitle: "Landlord" },
        { urlStep: "4", backendStep: "6", title: "Guarantor & Review", shortTitle: "Review" },
      ];
    }

    return [
      { urlStep: "1", backendStep: "1", title: "Loan Details", shortTitle: "Loan" },
      { urlStep: "2", backendStep: "2", title: "Bank & Income", shortTitle: "Bank" },
      { urlStep: "3", backendStep: "6", title: "Guarantor & Review", shortTitle: "Review" },
    ];
  }

  return [
    { urlStep: "1", backendStep: "1", title: "Loan Info", shortTitle: "Loan" },
    { urlStep: "2", backendStep: "2", title: "Bank Info", shortTitle: "Bank" },
    { urlStep: "3", backendStep: "3", title: "Office Info", shortTitle: "Office" },
    { urlStep: "4", backendStep: "4", title: "Other Info", shortTitle: "Other" },
    { urlStep: "5", backendStep: "5", title: "Landlord Info", shortTitle: "Landlord" },
    { urlStep: "6", backendStep: "6", title: "Guarantor Info", shortTitle: "Guarantor" },
  ];
}

export function parseDurationMonths(duration?: string | null): number {
  if (!duration) return 1;
  const map: Record<string, number> = {
    "1 month": 1,
    "3 months": 3,
    "6 months": 6,
    "12 months": 12,
  };
  if (map[duration]) return map[duration];
  const match = String(duration).match(/(\d+)/);
  if (match) {
    const parsed = Number(match[1]);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return 1;
}

export function calculateLoanPreview(
  amount?: string | number | null,
  duration?: string | null,
  interestRate: number = LOAN_FLOW_CONFIG.interestRatePercent
) {
  const principal = Number(amount) || 0;
  const durationMonths = parseDurationMonths(duration);
  const totalInterest = Math.round(principal * (interestRate / 100) * 100) / 100;
  const totalRepayable = Math.round((principal + totalInterest) * 100) / 100;
  const monthlyPayment =
    durationMonths > 0 ? Math.round((totalRepayable / durationMonths) * 100) / 100 : totalRepayable;

  return {
    principal,
    interestRate,
    totalInterest,
    totalRepayable,
    durationMonths,
    monthlyPayment,
  };
}
