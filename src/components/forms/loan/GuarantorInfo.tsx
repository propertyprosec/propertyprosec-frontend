"use client";

import CustomButton from "@/components/buttons/CustomButton";
import Checkbox from "@/components/inputs/Checkbox";
import CustomInput from "@/components/inputs/CustomInput";
// [REVERT_LEGACY_LOAN_FIELD] Uncomment when restoring guarantor addresses:
// import TextArea from "@/components/inputs/TextArea";
import TitleWithHR from "@/components/misc/TitleWithHR";
import { useQueryString } from "@/hooks/useQueryString";
import { useUser } from "@/hooks/useUser";
import { usePublicConfig } from "@/hooks/usePublicConfig";
import { zodResolver } from "@hookform/resolvers/zod";
import React, { useEffect } from "react";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import { z } from "zod";
import { cn } from "@/lib/utils";
import { useLoanRequestStore, IGuarantorInfo } from "@/store/state/loanStore";
import { useMutation } from "@tanstack/react-query";
import { takeLoanApi } from "@/services/loan.service";
import {
  extractServerErrorMessage,
  showToaster,
  validateNigerianPhoneNumber,
} from "@/lib/general";
import { formatPrice } from "@/lib/payment";
import { useRouter } from "next/navigation";
import { DASHBOARD_LOAN_ROUTE } from "@/constants/routes";
import { revalidateCacheTags } from "@/actions/cache";
import {
  calculateLoanPreview,
  ILoanWizardStep,
  LOAN_FLOW_CONFIG,
} from "@/constants/loanConfig";
import ErrorMessage from "@/components/misc/ErrorMessage";
import { Pencil } from "lucide-react";

const GuarantorInfoSchema = z.object({
  guarantorName: z
    .string()
    .trim()
    .min(2, { message: "Guarantor name is required" }),
  guarantorPhoneNumber: z
    .string()
    .min(1, { message: "Phone number is required" })
    .refine(validateNigerianPhoneNumber, {
      message:
        "Please enter a valid Nigerian phone number (e.g., 08012345678 or +2348012345678)",
    }),
  acceptedTerms: z.boolean().refine((val) => val === true, {
    message: "Please confirm your application details and loan terms to submit",
  }),

  // [REVERT_LEGACY_LOAN_FIELD] Unrecommended fields commented out for easy revert:
  // guarantorEmail: z.string().email({ message: "Invalid email address" }),
  // guarantorHomeAddress: z.string().min(5, { message: "Home address is required" }),
  // guarantorOfficeAddress: z.string().min(5, { message: "Office address is required" }),
});

interface Props {
  token: string;
  disabled?: boolean;
  onPrevStep?: () => void;
  onGoToBackendStep?: (backendStep: ILoanWizardStep["backendStep"]) => void;
}

const GuarantorInfoForm = ({
  token,
  disabled,
  onPrevStep,
  onGoToBackendStep,
}: Props) => {
  const { setQueryParam } = useQueryString();
  const { token: sessionToken } = useUser();
  const { config: publicConfig } = usePublicConfig();
  const activeInterestRate =
    publicConfig.loans.interestRatePercent ?? LOAN_FLOW_CONFIG.interestRatePercent;
  const authToken = token || sessionToken;
  const router = useRouter();

  const {
    amount,
    duration,
    reasonForLoanRequest,
    averageSalary,
    bankName,
    salaryAccountNumber,
    employerName,
    positionInOffice,
    landlordName,
    landlordBankName,
    landlordAccountNumber,
    existingFiles,
    addCompletedStep,
    guarantorName,
    setGuarantorName,
    guarantorPhoneNumber,
    setGuarantorPhoneNumber,
    resetAllForms,
  } = useLoanRequestStore();

  const mutation = useMutation({
    mutationFn: takeLoanApi,
    onSuccess: (data) => {
      const stepData = data?.data as IGuarantorInfo;
      if (stepData?.guarantorName) setGuarantorName(stepData.guarantorName);
      if (stepData?.guarantorPhoneNumber) {
        setGuarantorPhoneNumber(stepData.guarantorPhoneNumber);
      }
      addCompletedStep(6);
      revalidateCacheTags(["user-loans"]).catch((error) => {
        console.error("Failed to revalidate user loan tags:", error);
      });
      showToaster("Loan application submitted successfully!", "success");
      resetAllForms();
      router.push(DASHBOARD_LOAN_ROUTE);
    },
    onError: (error) => {
      showToaster(extractServerErrorMessage(error), "destructive");
    },
  });

  const {
    control,
    handleSubmit,
    formState: { errors, dirtyFields },
    setValue,
  } = useForm<z.infer<typeof GuarantorInfoSchema>>({
    resolver: zodResolver(GuarantorInfoSchema),
    defaultValues: {
      guarantorName: guarantorName || "",
      guarantorPhoneNumber: guarantorPhoneNumber || "",
      acceptedTerms: false,
    },
  });

  useEffect(() => {
    if (!dirtyFields.guarantorName && guarantorName) {
      setValue("guarantorName", guarantorName);
    }
    if (!dirtyFields.guarantorPhoneNumber && guarantorPhoneNumber) {
      setValue("guarantorPhoneNumber", guarantorPhoneNumber);
    }
  }, [guarantorName, guarantorPhoneNumber, dirtyFields, setValue]);

  const onSubmit: SubmitHandler<z.infer<typeof GuarantorInfoSchema>> = async (
    payload
  ) => {
    if (disabled) {
      showToaster("Please complete previous steps first", "destructive");
      return;
    }

    const formData = new FormData();
    formData.append("guarantorName", payload.guarantorName.trim());
    formData.append(
      "guarantorPhoneNumber",
      payload.guarantorPhoneNumber.trim()
    );

    setGuarantorName(payload.guarantorName);
    setGuarantorPhoneNumber(payload.guarantorPhoneNumber);

    mutation.mutate({ formData, token: authToken, step: "6" });
  };

  const goToPreviousStep = () => {
    if (onPrevStep) {
      onPrevStep();
    } else {
      setQueryParam("step", "5");
    }
  };

  const preview = calculateLoanPreview(amount, duration);
  const bankStatements = existingFiles.filter(
    (f) => f.fileType === "bank_statement"
  );

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className={cn(
        "bg-white rounded-xl border border-gray-200 shadow-sm p-5 sm:p-6 space-y-6",
        disabled && "opacity-60 pointer-events-none"
      )}
    >
      {/* Guarantor / Emergency Contact */}
      <div>
        <TitleWithHR
          title="Guarantor / Emergency Contact"
          className="mb-2 text-left"
        />
        <p className="text-xs sm:text-sm text-gray-500 mb-4">
          Provide one reliable contact we can reach if needed during
          verification.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Controller
            name="guarantorName"
            control={control}
            render={({ field }) => (
              <CustomInput
                {...field}
                label="Guarantor Full Name"
                name={field.name}
                placeholder="e.g. Grace Okonkwo"
                errorMessage={errors.guarantorName?.message}
              />
            )}
          />

          <Controller
            name="guarantorPhoneNumber"
            control={control}
            render={({ field }) => (
              <CustomInput
                {...field}
                label="Guarantor Phone Number"
                name={field.name}
                type="tel"
                inputMode="tel"
                placeholder="e.g. 08012345678"
                errorMessage={errors.guarantorPhoneNumber?.message}
              />
            )}
          />
        </div>
      </div>

      {/*
        [REVERT_LEGACY_LOAN_FIELD] Uncomment Email, Home Address, and Office Address below
        (and in GuarantorInfoSchema) to collect full guarantor details again.
      */}
      {/*
      <Controller name="guarantorEmail" ... />
      <Controller name="guarantorHomeAddress" ... />
      <Controller name="guarantorOfficeAddress" ... />
      */}

      {/* Application Review Summary */}
      <div className="space-y-4">
        <TitleWithHR title="Review Your Application" className="text-left" />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-900">
                Loan &amp; Repayment
              </h3>
              {onGoToBackendStep && (
                <button
                  type="button"
                  onClick={() => onGoToBackendStep("1")}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  <Pencil className="w-3 h-3" />
                  Edit
                </button>
              )}
            </div>
            <div className="space-y-1.5 text-xs sm:text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Amount</span>
                <span className="font-semibold text-gray-900">
                  {amount ? formatPrice(amount) : "-"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Duration</span>
                <span className="font-medium text-gray-900">
                  {duration || "-"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">
                  Total Repayable ({preview.interestRate}% interest)
                </span>
                <span className="font-bold text-primary">
                  {preview.principal > 0
                    ? formatPrice(preview.totalRepayable)
                    : "-"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Est. Monthly Payment</span>
                <span className="font-medium text-gray-900">
                  {preview.principal > 0
                    ? formatPrice(preview.monthlyPayment)
                    : "-"}
                </span>
              </div>
              {reasonForLoanRequest && (
                <div className="pt-1 border-t border-gray-200/70">
                  <span className="text-gray-500 block">Reason</span>
                  <span className="text-gray-800">{reasonForLoanRequest}</span>
                </div>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-900">
                Disbursement &amp; Income
              </h3>
              {onGoToBackendStep && (
                <button
                  type="button"
                  onClick={() => onGoToBackendStep("2")}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  <Pencil className="w-3 h-3" />
                  Edit
                </button>
              )}
            </div>
            <div className="space-y-1.5 text-xs sm:text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Disbursement To</span>
                <span className="font-semibold text-emerald-700 text-right">
                  {LOAN_FLOW_CONFIG.disbursementTarget === "applicant"
                    ? "Your Bank Account"
                    : "Landlord Account"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Bank</span>
                <span className="font-medium text-gray-900 text-right">
                  {bankName || "-"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Account Number</span>
                <span className="font-mono font-medium text-gray-900">
                  {salaryAccountNumber || "-"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Monthly Income</span>
                <span className="font-medium text-gray-900">
                  {averageSalary
                    ? formatPrice(averageSalary.replace(/,/g, ""))
                    : "-"}
                </span>
              </div>
              {(employerName || positionInOffice) && (
                <div className="flex justify-between gap-2">
                  <span className="text-gray-500">Work</span>
                  <span className="font-medium text-gray-900 text-right">
                    {[positionInOffice, employerName].filter(Boolean).join(" • ")}
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Bank Statement</span>
                <span className="font-medium text-gray-900 text-right truncate max-w-[180px]">
                  {bankStatements.length > 0
                    ? bankStatements
                        .map((f) => f.fileName || "Statement")
                        .join(", ")
                    : "Attached"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {LOAN_FLOW_CONFIG.disbursementTarget === "landlord" &&
          landlordName && (
            <div className="rounded-xl border border-gray-200 bg-gray-50/70 p-4 text-xs sm:text-sm space-y-1">
              <div className="flex items-center justify-between mb-1">
                <h3 className="font-semibold text-gray-900">
                  Landlord Payout Account
                </h3>
                {onGoToBackendStep && (
                  <button
                    type="button"
                    onClick={() => onGoToBackendStep("5")}
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    <Pencil className="w-3 h-3" />
                    Edit
                  </button>
                )}
              </div>
              <p className="text-gray-700">
                {landlordName} • {landlordBankName} ({landlordAccountNumber})
              </p>
            </div>
          )}
      </div>

      {/* Terms Confirmation */}
      <div className="rounded-lg border border-gray-200 p-4 bg-gray-50/50 space-y-2">
        <Controller
          name="acceptedTerms"
          control={control}
          render={({ field }) => (
            <Checkbox
              id="acceptedTerms"
              checked={field.value}
              onChange={(e) => field.onChange(e.target.checked)}
              labelClassName="text-xs sm:text-sm text-gray-700 font-normal"
              label={`I confirm all details provided are accurate and agree to the ${activeInterestRate}% interest rate and repayment terms.`}
            />
          )}
        />
        {errors.acceptedTerms?.message && (
          <ErrorMessage errorMessage={errors.acceptedTerms.message} />
        )}
      </div>

      <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
        <CustomButton
          type="button"
          variant="tertiary"
          onClick={goToPreviousStep}
          className="sm:w-auto px-6"
        >
          Back
        </CustomButton>
        <CustomButton
          type="submit"
          loading={mutation.isPending}
          loadingText="Submitting..."
          className="sm:w-auto px-6"
        >
          Submit Loan Application
        </CustomButton>
      </div>
    </form>
  );
};

export default GuarantorInfoForm;
