"use client";

import CustomButton from "@/components/buttons/CustomButton";
import DocumentUpload from "@/components/files/DocumentUpload";
import CustomInput from "@/components/inputs/CustomInput";
import SelectInput from "@/components/inputs/SelectInput";
import TitleWithHR from "@/components/misc/TitleWithHR";
import { useQueryString } from "@/hooks/useQueryString";
import { useUser } from "@/hooks/useUser";
import { extractServerErrorMessage, showToaster } from "@/lib/general";
import { zodResolver } from "@hookform/resolvers/zod";
import React, { useEffect, useMemo, useState } from "react";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import { NumericFormat } from "react-number-format";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { LoanStepResponse, takeLoanApi } from "@/services/loan.service";
import { useLoanRequestStore } from "@/store/state/loanStore";
import { cn } from "@/lib/utils";
import { LOANSTEPS_ENUM } from "@/constants/general";
import { LOAN_FLOW_CONFIG } from "@/constants/loanConfig";
import { revalidateCacheTags } from "@/actions/cache";
import { Info } from "lucide-react";

const KNOWN_BANKS = LOAN_FLOW_CONFIG.nigerianBanks.filter(
  (bank) => bank !== "Other"
);

const LoanBankInfoSchema = z.object({
  averageSalary: z
    .string()
    .min(1, { message: "Monthly salary is required" })
    .refine((val) => parseFloat(val.replace(/[^0-9.]/g, "")) > 0, {
      message: "Please enter a valid monthly income",
    }),
  employerName: z
    .string()
    .trim()
    .min(2, { message: "Employer or business name is required" }),
  positionInOffice: z
    .string()
    .trim()
    .min(2, { message: "Role or occupation is required" }),
  bankName: z.string().trim().min(2, { message: "Bank name is required" }),
  salaryAccountNumber: z
    .string()
    .trim()
    .regex(/^\d{10}$/, { message: "Account number must be exactly 10 digits" }),
  bvn: z
    .string()
    .trim()
    .regex(/^\d{11}$/, { message: "BVN must be exactly 11 digits" }),

  // [REVERT_LEGACY_LOAN_FIELD] Uncomment to re-require NIN alongside BVN:
  // nin: z
  //   .string()
  //   .trim()
  //   .regex(/^\d{11}$/, { message: "NIN must be exactly 11 digits" }),
});

interface Props {
  token: string;
  disabled?: boolean;
  onNextStep?: () => void;
  onPrevStep?: () => void;
}

const LoanBankInfo = ({
  token,
  disabled,
  onNextStep,
  onPrevStep,
}: Props) => {
  const [files, setFiles] = useState<File[] | undefined>(undefined);
  const [fileErrMessage, setFileErrMessage] = useState<string>("");
  const [useCustomBank, setUseCustomBank] = useState<boolean>(false);

  const { setQueryParam } = useQueryString();
  const { user, token: sessionToken } = useUser();
  const authToken = token || sessionToken;

  const {
    addCompletedStep,
    bankName,
    setBankName,
    averageSalary,
    setAverageSalary,
    salaryAccountNumber,
    setSalaryAccountNumber,
    bvn,
    setBvn,
    employerName,
    setEmployerName,
    positionInOffice,
    setPositionInOffice,
    existingFiles,
    setExistingFiles,
  } = useLoanRequestStore();

  const existingBankStatements = useMemo(
    () => existingFiles.filter((f) => f.fileType === "bank_statement"),
    [existingFiles]
  );

  const mutation = useMutation({
    mutationFn: takeLoanApi,
    onSuccess: (data, variables) => {
      const respData = data?.data as LoanStepResponse["2"] | undefined;
      setBankName(
        respData?.bankName || String(variables.formData.get("bankName") || "")
      );
      setAverageSalary(
        respData?.averageSalary !== undefined &&
          respData?.averageSalary !== null
          ? String(respData.averageSalary)
          : String(variables.formData.get("averageSalary") || "")
      );
      setSalaryAccountNumber(
        respData?.salaryAccountNumber ||
          String(variables.formData.get("salaryAccountNumber") || "")
      );
      setBvn(respData?.bvn || String(variables.formData.get("bvn") || ""));
      setEmployerName(
        respData?.employment?.employerName ||
          String(variables.formData.get("employerName") || "")
      );
      setPositionInOffice(
        respData?.employment?.positionInOffice ||
          String(variables.formData.get("positionInOffice") || "")
      );

      if (respData?.bankStatementFiles?.length) {
        const otherFiles = existingFiles.filter(
          (f) => f.fileType !== "bank_statement"
        );
        setExistingFiles([...otherFiles, ...respData.bankStatementFiles]);
      }

      addCompletedStep(2);
      addCompletedStep(3);
      revalidateCacheTags(["user-loans"]).catch((error) => {
        console.error("Failed to revalidate user loan tags:", error);
      });
      showToaster("Bank and income details saved", "success");
      if (onNextStep) {
        onNextStep();
      } else {
        setQueryParam("step", LOANSTEPS_ENUM.OFFICE_STEP_3);
      }
    },
    onError: (error) => {
      showToaster(extractServerErrorMessage(error), "destructive");
    },
  });

  const initialBankName = bankName || user?.bankName || "";

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors, dirtyFields },
    setValue,
  } = useForm<z.infer<typeof LoanBankInfoSchema>>({
    resolver: zodResolver(LoanBankInfoSchema),
    defaultValues: {
      averageSalary: averageSalary || user?.monthlySalary?.toString() || "",
      employerName: employerName || user?.businessName || "",
      positionInOffice: positionInOffice || "",
      bankName: initialBankName,
      salaryAccountNumber:
        salaryAccountNumber || user?.bankAccountNumber || "",
      bvn: bvn || user?.bvn || "",
    },
  });

  const watchedBankName = watch("bankName");

  useEffect(() => {
    const resolvedBank = bankName || user?.bankName || "";
    const resolvedSalary =
      averageSalary || user?.monthlySalary?.toString() || "";
    const resolvedAccount =
      salaryAccountNumber || user?.bankAccountNumber || "";
    const resolvedBvn = bvn || user?.bvn || "";
    const resolvedEmployer = employerName || user?.businessName || "";

    if (!dirtyFields.bankName && resolvedBank) {
      setValue("bankName", resolvedBank);
      if (!KNOWN_BANKS.includes(resolvedBank as any)) {
        setUseCustomBank(true);
      }
    }
    if (!dirtyFields.salaryAccountNumber && resolvedAccount) {
      setValue("salaryAccountNumber", resolvedAccount);
    }
    if (!dirtyFields.bvn && resolvedBvn) {
      setValue("bvn", resolvedBvn);
    }
    if (!dirtyFields.averageSalary && resolvedSalary) {
      setValue("averageSalary", resolvedSalary);
    }
    if (!dirtyFields.employerName && resolvedEmployer) {
      setValue("employerName", resolvedEmployer);
    }
    if (!dirtyFields.positionInOffice && positionInOffice) {
      setValue("positionInOffice", positionInOffice);
    }
  }, [
    user,
    bankName,
    averageSalary,
    salaryAccountNumber,
    bvn,
    employerName,
    positionInOffice,
    dirtyFields,
    setValue,
  ]);

  const onSubmit: SubmitHandler<z.infer<typeof LoanBankInfoSchema>> = async (
    payload
  ) => {
    if (disabled) {
      showToaster("Please complete previous steps first", "destructive");
      return;
    }

    const hasNewFiles = Boolean(files && files.length > 0);
    if (!hasNewFiles && existingBankStatements.length === 0) {
      const msg = "Please upload your bank statement (PDF or image)";
      setFileErrMessage(msg);
      showToaster(msg, "destructive");
      return;
    }

    setFileErrMessage("");
    const formData = new FormData();
    Object.entries(payload).forEach(([key, value]) => {
      const normalized =
        key === "averageSalary"
          ? String(value).replace(/[^0-9.]/g, "")
          : String(value).trim();
      formData.append(key, normalized);
    });

    if (files && files.length > 0) {
      files.forEach((file) => {
        formData.append("bankStatement[]", file);
      });
    }

    setBankName(payload.bankName);
    setAverageSalary(payload.averageSalary.replace(/[^0-9.]/g, ""));
    setSalaryAccountNumber(payload.salaryAccountNumber);
    setBvn(payload.bvn);
    setEmployerName(payload.employerName);
    setPositionInOffice(payload.positionInOffice);

    mutation.mutate({ formData, token: authToken, step: "2" });
  };

  const goToPreviousStep = () => {
    if (onPrevStep) {
      onPrevStep();
    } else {
      setQueryParam("step", "1");
    }
  };

  const selectDropdownValue = useCustomBank
    ? "Other"
    : KNOWN_BANKS.includes(watchedBankName as any)
    ? watchedBankName
    : watchedBankName
    ? "Other"
    : "";

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className={cn(
        "bg-white rounded-xl border border-gray-200 shadow-sm p-5 sm:p-6 space-y-6",
        disabled && "opacity-60 pointer-events-none"
      )}
    >
      {/* Employment & Income */}
      <div>
        <TitleWithHR title="Employment & Income" className="mb-4 text-left" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Controller
            name="employerName"
            control={control}
            render={({ field }) => (
              <CustomInput
                {...field}
                label="Employer or Business Name"
                name={field.name}
                type="text"
                placeholder="e.g. Acme Ltd or Self-Employed"
                errorMessage={errors.employerName?.message}
              />
            )}
          />
          <Controller
            name="positionInOffice"
            control={control}
            render={({ field }) => (
              <CustomInput
                {...field}
                label="Occupation"
                name={field.name}
                type="text"
                placeholder="e.g. Software Engineer"
                errorMessage={errors.positionInOffice?.message}
              />
            )}
          />
          <Controller
            name="averageSalary"
            control={control}
            render={({ field }) => (
              <NumericFormat
                {...field}
                label="Average Monthly Income"
                prefix="₦"
                name={field.name}
                type="text"
                placeholder="e.g. 250,000"
                errorMessage={errors.averageSalary?.message}
                thousandSeparator
                allowNegative={false}
                customInput={CustomInput}
              />
            )}
          />
        </div>
      </div>

      {/* Disbursement Bank & Identity */}
      <div>
        <TitleWithHR
          title={
            LOAN_FLOW_CONFIG.disbursementTarget === "applicant"
              ? "Disbursement Bank & Identity"
              : "Bank & Identity Info"
          }
          className="mb-3 text-left"
        />

        {LOAN_FLOW_CONFIG.disbursementTarget === "applicant" && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-blue-100 bg-blue-50/70 px-3.5 py-2.5 text-xs text-blue-900">
            <Info className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              Approved loan funds will be transferred directly to this bank
              account.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
          <div className="space-y-3">
            <SelectInput
              formLabel="Bank Name"
              name="bankSelect"
              value={selectDropdownValue}
              placeholder="Select your bank"
              options={LOAN_FLOW_CONFIG.nigerianBanks.map((bank) => ({
                label: bank,
                value: bank,
              }))}
              onValueChange={(value) => {
                if (value === "Other") {
                  setUseCustomBank(true);
                  if (KNOWN_BANKS.includes(watchedBankName as any)) {
                    setValue("bankName", "", { shouldDirty: true });
                  }
                } else {
                  setUseCustomBank(false);
                  setValue("bankName", value, {
                    shouldValidate: true,
                    shouldDirty: true,
                  });
                }
              }}
              errorMessage={
                !useCustomBank ? errors.bankName?.message : undefined
              }
            />

            {(useCustomBank ||
              (watchedBankName &&
                !KNOWN_BANKS.includes(watchedBankName as any))) && (
              <Controller
                name="bankName"
                control={control}
                render={({ field }) => (
                  <CustomInput
                    {...field}
                    label="Specify Bank Name"
                    name={field.name}
                    type="text"
                    placeholder="Enter bank name"
                    errorMessage={errors.bankName?.message}
                  />
                )}
              />
            )}
          </div>

          <Controller
            name="salaryAccountNumber"
            control={control}
            render={({ field }) => (
              <CustomInput
                {...field}
                label="Account Number (10 digits)"
                name={field.name}
                value={field.value || ""}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, "").slice(0, 10);
                  field.onChange(digits);
                }}
                type="text"
                inputMode="numeric"
                maxLength={10}
                placeholder="e.g. 0123456789"
                errorMessage={errors.salaryAccountNumber?.message}
              />
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Controller
            name="bvn"
            control={control}
            render={({ field }) => (
              <CustomInput
                {...field}
                label="Bank Verification Number (BVN)"
                name={field.name}
                value={field.value || ""}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, "").slice(0, 11);
                  field.onChange(digits);
                }}
                type="text"
                inputMode="numeric"
                maxLength={11}
                placeholder="11-digit BVN"
                errorMessage={errors.bvn?.message}
              />
            )}
          />

          {/*
            [REVERT_LEGACY_LOAN_FIELD] NIN input removed in simplified flow (BVN is sufficient).
            Uncomment below and in LoanBankInfoSchema to require NIN again.
          */}
          {/*
          <Controller
            name="nin"
            control={control}
            render={({ field }) => (
              <CustomInput
                {...field}
                label="NIN"
                name={field.name}
                value={field.value || ""}
                onChange={(e) => field.onChange(e.target.value.replace(/\D/g, "").slice(0, 11))}
                inputMode="numeric"
                maxLength={11}
                placeholder="Enter your 11-digit NIN"
                errorMessage={errors.nin?.message}
              />
            )}
          />
          */}
        </div>
      </div>

      {/* Bank Statement Upload (PDF & Image) */}
      <div>
        <TitleWithHR title="Bank Statement" className="mb-3 text-left" />
        <DocumentUpload
          label="Upload recent bank statement (PDF or screenshot)"
          helperText="Last 3–6 months statement from your bank app works great (PDF, PNG, or JPG)."
          files={files}
          setFiles={(next) => {
            setFiles(next);
            setFileErrMessage("");
          }}
          existingFiles={existingBankStatements}
          acceptPdf={true}
          maxFiles={3}
          errorMessage={fileErrMessage}
        />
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
          loadingText="Saving..."
          className="sm:w-auto px-6"
        >
          Save &amp; Continue
        </CustomButton>
      </div>
    </form>
  );
};

export default LoanBankInfo;
