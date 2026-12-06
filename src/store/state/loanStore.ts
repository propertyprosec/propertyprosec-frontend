import { create } from "zustand";
import { persist, createJSONStorage as createStore } from "zustand/middleware";
import localForage from "localforage";
import { ILoanFile, IOngoingLoanDraftResponse } from "@/interface/loan";

export type IFormStep = "1" | "2" | "3" | "4" | "5" | "6";

export interface IPersonalInfo {
  fullName: string;
  email: string;
  phoneNumber: string;
  stateOfOrigin: string;
  nationality: string;
  homeAddress: string;
  religion: string;
  nextOfKin: string;
  amount: string;
  duration: string;
}

export interface IBankInfo {
  averageSalary: string;
  bankName: string;
  salaryAccountNumber: string;
  nin: string;
  bvn: string;
}

export interface IOfficeInfo {
  officeName: string;
  employerName: string;
  positionInOffice: string;
  officeContact: string;
  officeAddress: string;
}

export interface ILoanDetails {
  amount: string;
  duration: string;
  noOfRooms: string;
  noOfYears: string;
  reasonForLoanRequest: string;
}

export interface ILandlordInfo {
  landlordName: string;
  landlordBankName: string;
  landlordAccountNumber: string;
  landlordAddress: string;
  landlordPhoneNumber: string;
}

export interface IGuarantorInfo {
  guarantorName: string;
  guarantorEmail: string;
  guarantorHomeAddress: string;
  guarantorOfficeAddress: string;
  guarantorPhoneNumber: string;
}

export interface IFormProgress {
  ownerUserId: string | null;
  hasServerDraft: boolean;
  existingFiles: ILoanFile[];
  currentStep: IFormStep;
  visitedSteps: number[];
  completedSteps: number[];
}

export interface ILoanRequestData
  extends IPersonalInfo,
    IBankInfo,
    IOfficeInfo,
    ILoanDetails,
    ILandlordInfo,
    IGuarantorInfo,
    IFormProgress {
  // Personal Info setters
  setFullName: (fullName: string) => void;
  setEmail: (email: string) => void;
  setPhoneNumber: (phoneNumber: string) => void;
  setStateOfOrigin: (stateOfOrigin: string) => void;
  setNationality: (nationality: string) => void;
  setHomeAddress: (homeAddress: string) => void;
  setReligion: (religion: string) => void;
  setNextOfKin: (nextOfKin: string) => void;

  // Bank Info setters
  setAverageSalary: (averageSalary: string) => void;
  setBankName: (bankName: string) => void;
  setSalaryAccountNumber: (salaryAccountNumber: string) => void;
  setNin: (nin: string) => void;
  setBvn: (bvn: string) => void;

  // Office Info setters
  setOfficeName: (officeName: string) => void;
  setEmployerName: (employerName: string) => void;
  setPositionInOffice: (positionInOffice: string) => void;
  setOfficeContact: (officeContact: string) => void;
  setOfficeAddress: (officeAddress: string) => void;

  // Loan Details setters
  setAmount: (amount: string) => void;
  setDuration: (duration: string) => void;
  setNoOfRooms: (noOfRooms: string) => void;
  setNoOfYears: (noOfYears: string) => void;
  setReasonForLoanRequest: (reasonForLoanRequest: string) => void;

  // Landlord Info setters
  setLandlordName: (landlordName: string) => void;
  setLandlordBankName: (landlordBankName: string) => void;
  setLandlordAccountNumber: (landlordAccountNumber: string) => void;
  setLandlordAddress: (landlordAddress: string) => void;
  setLandlordPhoneNumber: (landlordPhoneNumber: string) => void;

  // Guarantor Info setters
  setGuarantorName: (guarantorName: string) => void;
  setGuarantorEmail: (guarantorEmail: string) => void;
  setGuarantorHomeAddress: (guarantorHomeAddress: string) => void;
  setGuarantorOfficeAddress: (guarantorOfficeAddress: string) => void;
  setGuarantorPhoneNumber: (guarantorPhoneNumber: string) => void;

  // Form progress & server hydration methods
  setCurrentStep: (step: IFormStep) => void;
  addVisitedStep: (step: number) => void;
  addCompletedStep: (step: number) => void;
  removeCompletedStep: (step: number) => void;
  setExistingFiles: (files: ILoanFile[]) => void;
  hydrateFromServer: (
    userId: string,
    draftResponse: IOngoingLoanDraftResponse | null
  ) => void;

  // Reset functionality
  resetAllForms: () => void;
}

const EMPTY_FORM_FIELDS = {
  fullName: "",
  email: "",
  phoneNumber: "",
  stateOfOrigin: "",
  nationality: "",
  homeAddress: "",
  religion: "",
  nextOfKin: "",
  averageSalary: "",
  bankName: "",
  salaryAccountNumber: "",
  nin: "",
  bvn: "",
  officeName: "",
  employerName: "",
  positionInOffice: "",
  officeContact: "",
  officeAddress: "",
  amount: "",
  duration: "",
  noOfRooms: "",
  noOfYears: "",
  reasonForLoanRequest: "",
  landlordName: "",
  landlordBankName: "",
  landlordAccountNumber: "",
  landlordAddress: "",
  landlordPhoneNumber: "",
  guarantorName: "",
  guarantorEmail: "",
  guarantorHomeAddress: "",
  guarantorOfficeAddress: "",
  guarantorPhoneNumber: "",
  ownerUserId: null as string | null,
  hasServerDraft: false,
  existingFiles: [] as ILoanFile[],
  currentStep: "1" as IFormStep,
  visitedSteps: [] as number[],
  completedSteps: [] as number[],
};

export const useLoanRequestStore = create(
  persist<ILoanRequestData>(
    (set) => ({
      ...EMPTY_FORM_FIELDS,

      // Personal Info setters
      setFullName: (fullName: string) => set({ fullName }),
      setEmail: (email: string) => set({ email }),
      setPhoneNumber: (phoneNumber: string) => set({ phoneNumber }),
      setStateOfOrigin: (stateOfOrigin: string) => set({ stateOfOrigin }),
      setNationality: (nationality: string) => set({ nationality }),
      setHomeAddress: (homeAddress: string) => set({ homeAddress }),
      setReligion: (religion: string) => set({ religion }),
      setNextOfKin: (nextOfKin: string) => set({ nextOfKin }),

      // Bank Info setters
      setAverageSalary: (averageSalary: string) => set({ averageSalary }),
      setBankName: (bankName: string) => set({ bankName }),
      setSalaryAccountNumber: (salaryAccountNumber: string) =>
        set({ salaryAccountNumber }),
      setNin: (nin: string) => set({ nin }),
      setBvn: (bvn: string) => set({ bvn }),

      // Office Info setters
      setOfficeName: (officeName: string) => set({ officeName }),
      setEmployerName: (employerName: string) => set({ employerName }),
      setPositionInOffice: (positionInOffice: string) =>
        set({ positionInOffice }),
      setOfficeContact: (officeContact: string) => set({ officeContact }),
      setOfficeAddress: (officeAddress: string) => set({ officeAddress }),

      // Loan Details setters
      setAmount: (amount: string) => set({ amount }),
      setDuration: (duration: string) => set({ duration }),
      setNoOfRooms: (noOfRooms: string) => set({ noOfRooms }),
      setNoOfYears: (noOfYears: string) => set({ noOfYears }),
      setReasonForLoanRequest: (reasonForLoanRequest: string) =>
        set({ reasonForLoanRequest }),

      // Landlord Info setters
      setLandlordName: (landlordName: string) => set({ landlordName }),
      setLandlordBankName: (landlordBankName: string) =>
        set({ landlordBankName }),
      setLandlordAccountNumber: (landlordAccountNumber: string) =>
        set({ landlordAccountNumber }),
      setLandlordAddress: (landlordAddress: string) =>
        set({ landlordAddress }),
      setLandlordPhoneNumber: (landlordPhoneNumber: string) =>
        set({ landlordPhoneNumber }),

      // Guarantor Info setters
      setGuarantorName: (guarantorName: string) => set({ guarantorName }),
      setGuarantorEmail: (guarantorEmail: string) => set({ guarantorEmail }),
      setGuarantorHomeAddress: (guarantorHomeAddress: string) =>
        set({ guarantorHomeAddress }),
      setGuarantorOfficeAddress: (guarantorOfficeAddress: string) =>
        set({ guarantorOfficeAddress }),
      setGuarantorPhoneNumber: (guarantorPhoneNumber: string) =>
        set({ guarantorPhoneNumber }),

      // Form progress methods
      setCurrentStep: (step: IFormStep) => set({ currentStep: step }),
      addVisitedStep: (step: number) =>
        set((state) => ({
          visitedSteps: state.visitedSteps.includes(step)
            ? state.visitedSteps
            : [...state.visitedSteps, step],
        })),
      addCompletedStep: (step: number) =>
        set((state) => ({
          completedSteps: state.completedSteps.includes(step)
            ? state.completedSteps
            : [...state.completedSteps, step],
        })),
      removeCompletedStep: (step: number) =>
        set((state) => ({
          completedSteps: state.completedSteps.filter((s) => s !== step),
        })),
      setExistingFiles: (files: ILoanFile[]) => set({ existingFiles: files }),

      hydrateFromServer: (
        userId: string,
        draftResponse: IOngoingLoanDraftResponse | null
      ) =>
        set((state) => {
          const isDifferentUser =
            Boolean(state.ownerUserId) && state.ownerUserId !== userId;
          const base = isDifferentUser ? { ...EMPTY_FORM_FIELDS } : state;

          if (!draftResponse) {
            return {
              ...base,
              ownerUserId: userId,
            };
          }

          if (draftResponse.draft) {
            const {
              loanRequest,
              bank,
              employment,
              landlord,
              guarantor,
              files,
              completedSteps,
            } = draftResponse.draft;

            return {
              ...base,
              ownerUserId: userId,
              hasServerDraft: true,
              amount: loanRequest?.amount || base.amount || "",
              duration: loanRequest?.duration || base.duration || "",
              noOfRooms: loanRequest?.noOfRooms || base.noOfRooms || "",
              noOfYears: loanRequest?.noOfYears || base.noOfYears || "",
              reasonForLoanRequest:
                loanRequest?.reasonForLoanRequest ||
                base.reasonForLoanRequest ||
                "",
              ...(bank
                ? {
                    averageSalary:
                      bank.averageSalary !== undefined &&
                      bank.averageSalary !== null
                        ? String(bank.averageSalary)
                        : base.averageSalary,
                    bankName: bank.bankName || base.bankName || "",
                    salaryAccountNumber:
                      bank.salaryAccountNumber ||
                      base.salaryAccountNumber ||
                      "",
                    nin: bank.nin || base.nin || "",
                    bvn: bank.bvn || base.bvn || "",
                  }
                : {}),
              ...(employment
                ? {
                    officeName: employment.officeName || base.officeName || "",
                    employerName:
                      employment.employerName || base.employerName || "",
                    positionInOffice:
                      employment.positionInOffice ||
                      base.positionInOffice ||
                      "",
                    officeContact:
                      employment.officeContact || base.officeContact || "",
                    officeAddress:
                      employment.officeAddress || base.officeAddress || "",
                  }
                : {}),
              ...(landlord
                ? {
                    landlordName: landlord.name || base.landlordName || "",
                    landlordBankName:
                      landlord.bankName || base.landlordBankName || "",
                    landlordAccountNumber:
                      landlord.accountNumber ||
                      base.landlordAccountNumber ||
                      "",
                    landlordAddress:
                      landlord.address || base.landlordAddress || "",
                    landlordPhoneNumber:
                      landlord.phoneNumber || base.landlordPhoneNumber || "",
                  }
                : {}),
              ...(guarantor
                ? {
                    guarantorName: guarantor.name || base.guarantorName || "",
                    guarantorEmail:
                      guarantor.email || base.guarantorEmail || "",
                    guarantorHomeAddress:
                      guarantor.homeAddress || base.guarantorHomeAddress || "",
                    guarantorOfficeAddress:
                      guarantor.officeAddress ||
                      base.guarantorOfficeAddress ||
                      "",
                    guarantorPhoneNumber:
                      guarantor.phoneNumber || base.guarantorPhoneNumber || "",
                  }
                : {}),
              existingFiles: files || [],
              completedSteps: completedSteps || [],
            };
          }

          // No ongoing server draft: reset stale draft progress and prefill returning borrower data
          const prev = draftResponse.previousData;
          const freshBase =
            isDifferentUser || state.hasServerDraft
              ? { ...EMPTY_FORM_FIELDS }
              : {
                  ...base,
                  completedSteps: [],
                  visitedSteps: [],
                  existingFiles: [],
                  hasServerDraft: false,
                  currentStep: "1" as IFormStep,
                };

          return {
            ...freshBase,
            ownerUserId: userId,
            hasServerDraft: false,
            ...(prev?.bank
              ? {
                  averageSalary:
                    freshBase.averageSalary ||
                    (prev.bank.averageSalary !== undefined &&
                    prev.bank.averageSalary !== null
                      ? String(prev.bank.averageSalary)
                      : ""),
                  bankName: freshBase.bankName || prev.bank.bankName || "",
                  salaryAccountNumber:
                    freshBase.salaryAccountNumber ||
                    prev.bank.salaryAccountNumber ||
                    "",
                  nin: freshBase.nin || prev.bank.nin || "",
                  bvn: freshBase.bvn || prev.bank.bvn || "",
                }
              : {}),
            ...(prev?.employment
              ? {
                  officeName:
                    freshBase.officeName || prev.employment.officeName || "",
                  employerName:
                    freshBase.employerName ||
                    prev.employment.employerName ||
                    "",
                  positionInOffice:
                    freshBase.positionInOffice ||
                    prev.employment.positionInOffice ||
                    "",
                  officeContact:
                    freshBase.officeContact ||
                    prev.employment.officeContact ||
                    "",
                  officeAddress:
                    freshBase.officeAddress ||
                    prev.employment.officeAddress ||
                    "",
                }
              : {}),
            ...(prev?.landlord
              ? {
                  landlordName:
                    freshBase.landlordName || prev.landlord.name || "",
                  landlordBankName:
                    freshBase.landlordBankName || prev.landlord.bankName || "",
                  landlordAccountNumber:
                    freshBase.landlordAccountNumber ||
                    prev.landlord.accountNumber ||
                    "",
                  landlordAddress:
                    freshBase.landlordAddress || prev.landlord.address || "",
                  landlordPhoneNumber:
                    freshBase.landlordPhoneNumber ||
                    prev.landlord.phoneNumber ||
                    "",
                }
              : {}),
            ...(prev?.guarantor
              ? {
                  guarantorName:
                    freshBase.guarantorName || prev.guarantor.name || "",
                  guarantorEmail:
                    freshBase.guarantorEmail || prev.guarantor.email || "",
                  guarantorHomeAddress:
                    freshBase.guarantorHomeAddress ||
                    prev.guarantor.homeAddress ||
                    "",
                  guarantorOfficeAddress:
                    freshBase.guarantorOfficeAddress ||
                    prev.guarantor.officeAddress ||
                    "",
                  guarantorPhoneNumber:
                    freshBase.guarantorPhoneNumber ||
                    prev.guarantor.phoneNumber ||
                    "",
                }
              : {}),
          };
        }),

      // Reset functionality
      resetAllForms: () => set({ ...EMPTY_FORM_FIELDS }),
    }),
    {
      name: "loan-request-data",
      storage: createStore(() => localForage as any),
    }
  )
);
