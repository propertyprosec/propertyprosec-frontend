"use client";

import CustomButton from "@/components/buttons/CustomButton";
// [REVERT_LEGACY_LOAN_FIELD] Uncomment to restore personal photo upload:
// import NewImagePreview from "@/components/files/NewImagePreview";
// import { SelectedImagePreview } from "@/interface/image";
import CustomInput from "@/components/inputs/CustomInput";
import SelectInput from "@/components/inputs/SelectInput";
import TextArea from "@/components/inputs/TextArea";
import TitleWithHR from "@/components/misc/TitleWithHR";
import { useQueryString } from "@/hooks/useQueryString";
import { ICountry } from "@/interface/location";
import { zodResolver } from "@hookform/resolvers/zod";
import React, { useEffect } from "react";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import { z } from "zod";
import { useUser } from "@/hooks/useUser";
import { usePublicConfig } from "@/hooks/usePublicConfig";
import {
  extractServerErrorMessage,
  showToaster,
  validateNigerianPhoneNumber,
} from "@/lib/general";
import { formatPrice } from "@/lib/payment";
import { takeLoanApi } from "@/services/loan.service";
import { useMutation } from "@tanstack/react-query";
import { LOANSTEPS_ENUM } from "@/constants/general";
import { useLoanRequestStore, IPersonalInfo } from "@/store/state/loanStore";
import { revalidateCacheTags } from "@/actions/cache";
import {
  calculateLoanPreview,
  LOAN_FLOW_CONFIG,
} from "@/constants/loanConfig";
import { Banknote, CheckCircle2, Info } from "lucide-react";
import Link from "next/link";
import { DASHBOARD_LOAN_ROUTE } from "@/constants/routes";

const LoanInfoSchema = z.object({
  amount: z.string().min(1, { message: "Loan amount is required" }),
  duration: z.string().min(1, { message: "Repayment duration is required" }),
  reasonForLoanRequest: z
    .string()
    .trim()
    .min(10, {
      message: "Please provide at least 10 characters explaining your reason",
    })
    .max(255, { message: "Reason cannot exceed 255 characters" }),
  fullName: z.string().trim().min(2, { message: "Full name is required" }),
  email: z.string().email({ message: "Invalid email address" }),
  phoneNumber: z
    .string()
    .min(1, { message: "Phone number is required" })
    .refine(validateNigerianPhoneNumber, {
      message:
        "Enter a valid Nigerian phone number (e.g., 08012345678 or +2348012345678)",
    }),
  homeAddress: z
    .string()
    .trim()
    .min(5, { message: "Home address must be at least 5 characters" }),

  // [REVERT_LEGACY_LOAN_FIELD] Unrecommended fields commented out for quick revert:
  // stateOfOrigin: z.string().min(1, { message: "State of origin is required" }),
  // nationality: z.string().min(1, { message: "Nationality is required" }),
  // religion: z.string().min(1, { message: "Religion is required" }),
  // nextOfKinName: z.string().min(1, { message: "Next of kin is required" }),
});

interface Props {
  countries: ICountry[];
  token?: string;
  disabled?: boolean;
  onNextStep?: () => void;
  onPrevStep?: () => void;
  isFirstStep?: boolean;
}

const LoanInfoForm = ({
  countries,
  token: propToken,
  onNextStep,
  isFirstStep = true,
}: Props) => {
  // [REVERT_LEGACY_LOAN_FIELD] Uncomment to restore Step 1 photo upload & country-state selection:
  // const [selectedPhoto, setSelectedPhoto] = useState<SelectedImagePreview | null>(null);
  // const [files, setFiles] = useState<File[] | undefined>(undefined);
  // const [selectedCountry, setSelectedCountry] = useState<ICountry>();
  // const [hasSelectedCountry, setHasSelectedCountry] = useState<boolean>(false);
  // const [fileErrMessage, setFileErrMessage] = useState<string>("");

  const { setQueryParam } = useQueryString();
  const { user, token: sessionToken } = useUser();
  const authToken = propToken || sessionToken;

  const {
    addCompletedStep,
    amount,
    setAmount,
    duration,
    setDuration,
    reasonForLoanRequest,
    setReasonForLoanRequest,
    fullName,
    setFullName,
    email,
    setEmail,
    phoneNumber,
    setPhoneNumber,
    homeAddress,
    setHomeAddress,
  } = useLoanRequestStore();

  const mutation = useMutation({
    mutationFn: takeLoanApi,
    onSuccess: (data, variables) => {
      const stepData = data?.data as IPersonalInfo;
      setAmount(stepData?.amount || String(variables.formData.get("amount") || ""));
      setDuration(
        stepData?.duration || String(variables.formData.get("duration") || "")
      );
      setReasonForLoanRequest(
        String(variables.formData.get("reasonForLoanRequest") || "")
      );
      addCompletedStep(1);
      revalidateCacheTags(["user-loans"]).catch((error) => {
        console.error("Failed to revalidate user loan tags:", error);
      });
      if (onNextStep) {
        onNextStep();
      } else {
        setQueryParam("step", LOANSTEPS_ENUM.BANK_STEP_2);
      }
    },
    onError: (error) => {
      showToaster(extractServerErrorMessage(error), "destructive");
    },
  });

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors, dirtyFields },
    setValue,
  } = useForm<z.infer<typeof LoanInfoSchema>>({
    resolver: zodResolver(LoanInfoSchema),
    defaultValues: {
      amount: amount || "",
      duration: duration || "",
      reasonForLoanRequest: reasonForLoanRequest || "",
      email: user?.email || email || "",
      phoneNumber: user?.phoneNumber || phoneNumber || "",
      fullName: user?.fullName || fullName || "",
      homeAddress: user?.homeAddress || homeAddress || "",
      // [REVERT_LEGACY_LOAN_FIELD]
      // nextOfKinName: user?.nextOfKinName || "",
      // nationality: user?.nationality || "",
      // stateOfOrigin: user?.stateOfOrigin || "",
      // religion: user?.religion || "",
    },
  });

  useEffect(() => {
    if (user) {
      if (!dirtyFields.email && (user.email || email)) {
        setValue("email", user.email || email || "");
      }
      if (!dirtyFields.phoneNumber && (user.phoneNumber || phoneNumber)) {
        setValue("phoneNumber", user.phoneNumber || phoneNumber || "");
      }
      if (!dirtyFields.fullName && (user.fullName || fullName)) {
        setValue("fullName", user.fullName || fullName || "");
      }
      if (!dirtyFields.homeAddress && (user.homeAddress || homeAddress)) {
        setValue("homeAddress", user.homeAddress || homeAddress || "");
      }
    }
    if (!dirtyFields.amount && amount) setValue("amount", amount);
    if (!dirtyFields.duration && duration) setValue("duration", duration);
    if (!dirtyFields.reasonForLoanRequest && reasonForLoanRequest) {
      setValue("reasonForLoanRequest", reasonForLoanRequest);
    }
  }, [
    user,
    amount,
    duration,
    reasonForLoanRequest,
    email,
    phoneNumber,
    fullName,
    homeAddress,
    dirtyFields,
    setValue,
  ]);

  const watchedAmount = watch("amount");
  const watchedDuration = watch("duration");
  const watchedReason = watch("reasonForLoanRequest") || "";

  const { config: publicConfig } = usePublicConfig();
  const activeLoanConfig = publicConfig.loans;
  const activeLoanAmounts =
    activeLoanConfig.allowedAmounts?.length > 0
      ? activeLoanConfig.allowedAmounts
      : LOAN_FLOW_CONFIG.loanAmounts;
  const activeLoanDurations =
    activeLoanConfig.allowedDurations?.length > 0
      ? activeLoanConfig.allowedDurations
      : LOAN_FLOW_CONFIG.loanDurations;

  const preview = calculateLoanPreview(
    watchedAmount,
    watchedDuration,
    activeLoanConfig.interestRatePercent ?? LOAN_FLOW_CONFIG.interestRatePercent
  );
  const hasValidProfilePhone = Boolean(
    user?.phoneNumber && validateNigerianPhoneNumber(user.phoneNumber)
  );
  const hasCompleteProfileSummary = Boolean(
    user?.fullName &&
      user.fullName.trim().length >= 2 &&
      user?.email &&
      hasValidProfilePhone
  );

  // [REVERT_LEGACY_LOAN_FIELD] Unused prop reference retained for easy revert of nationality/state dropdowns
  void countries;

  const onSubmit: SubmitHandler<z.infer<typeof LoanInfoSchema>> = async (
    payload
  ) => {
    // [REVERT_LEGACY_LOAN_FIELD] Restore personal image validation when uncommenting Upload Pictures:
    // if (!files || files.length < 1) {
    //   setFileErrMessage("Please upload at least one image");
    //   showToaster("Please upload at least one image", "destructive");
    //   return;
    // }

    const formData = new FormData();
    Object.entries(payload).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).trim() !== "") {
        formData.append(key, String(value).trim());
      }
    });

    setAmount(payload.amount);
    setDuration(payload.duration);
    setReasonForLoanRequest(payload.reasonForLoanRequest);
    setFullName(payload.fullName);
    setEmail(payload.email);
    setPhoneNumber(payload.phoneNumber);
    setHomeAddress(payload.homeAddress);

    mutation.mutate({ formData, token: authToken, step: "1" });
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 sm:p-6 space-y-6"
    >
      <div>
        <TitleWithHR title="Loan Details" className="mb-4 text-left" />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Controller
            name="amount"
            control={control}
            render={({ field }) => (
              <SelectInput
                {...field}
                formLabel="How much do you need?"
                name={field.name}
                value={field.value || ""}
                options={activeLoanAmounts.map((item) => ({
                  label: formatPrice(item),
                  value: item,
                }))}
                onValueChange={(value) => field.onChange(value)}
                placeholder={`Select amount (${formatPrice(activeLoanAmounts[0] || 10000)} – ${formatPrice(activeLoanAmounts[activeLoanAmounts.length - 1] || 200000)})`}
                errorMessage={errors.amount?.message}
              />
            )}
          />

          <Controller
            name="duration"
            control={control}
            render={({ field }) => (
              <SelectInput
                {...field}
                formLabel="Repayment Duration"
                name={field.name}
                value={field.value || ""}
                placeholder="Choose duration"
                options={activeLoanDurations.map((item) => ({
                  label: item,
                  value: item,
                }))}
                onValueChange={(value) => field.onChange(value)}
                errorMessage={errors.duration?.message}
              />
            )}
          />
        </div>

        {/* Live Repayment Preview */}
        {preview.principal > 0 && (
          <div className="mt-5 rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                <Banknote className="w-4 h-4 text-primary" />
                <span>Repayment Estimate</span>
              </div>
              {activeLoanConfig.disbursementTarget === "applicant" && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                  <CheckCircle2 className="w-3 h-3" />
                  Disbursed directly to your bank account
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div className="bg-white rounded-lg p-3 border border-gray-100">
                <p className="text-xs text-gray-500">Loan Amount</p>
                <p className="font-semibold text-gray-900">
                  {formatPrice(preview.principal)}
                </p>
              </div>
              <div className="bg-white rounded-lg p-3 border border-gray-100">
                <p className="text-xs text-gray-500">
                  Interest ({preview.interestRate}%)
                </p>
                <p className="font-semibold text-gray-900">
                  {formatPrice(preview.totalInterest)}
                </p>
              </div>
              <div className="bg-white rounded-lg p-3 border border-gray-100">
                <p className="text-xs text-gray-500">Total Repayable</p>
                <p className="font-bold text-primary">
                  {formatPrice(preview.totalRepayable)}
                </p>
              </div>
              <div className="bg-white rounded-lg p-3 border border-gray-100">
                <p className="text-xs text-gray-500">
                  Est. Monthly ({preview.durationMonths} mo)
                </p>
                <p className="font-semibold text-gray-900">
                  {formatPrice(preview.monthlyPayment)}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Loan Purpose */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="text-xs md:text-sm font-medium text-gray-700">
            Quick purpose suggestions
          </span>
          <span className="text-xs text-gray-400">
            {watchedReason.length}/255 characters
          </span>
        </div>

        <div className="flex flex-wrap gap-2 mb-3">
          {LOAN_FLOW_CONFIG.reasonPresets.map((preset) => {
            const isSelected = watchedReason.trim() === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() =>
                  setValue("reasonForLoanRequest", preset, {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  isSelected
                    ? "bg-primary text-white border-primary"
                    : "bg-gray-50 text-gray-700 border-gray-200 hover:border-gray-300"
                }`}
              >
                {preset}
              </button>
            );
          })}
        </div>

        <Controller
          name="reasonForLoanRequest"
          control={control}
          render={({ field }) => (
            <TextArea
              {...field}
              label="Reason for Loan"
              name={field.name}
              maxLength={255}
              placeholder="Briefly describe what you need the loan for (at least 10 characters)"
              errorMessage={errors.reasonForLoanRequest?.message}
            />
          )}
        />
      </div>

      {/* Applicant Summary / Missing Basic Fields */}
      <div>
        <TitleWithHR title="Your Details" className="mb-4 text-left" />

        {hasCompleteProfileSummary ? (
          <div className="rounded-lg border border-gray-200 bg-gray-50/70 p-4 mb-5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-gray-500 mb-2">
              <Info className="w-3.5 h-3.5" />
              <span>Pre-filled from your verified account profile</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
              <div>
                <p className="text-xs text-gray-500">Full Name</p>
                <p className="font-medium text-gray-900">{user?.fullName}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Email</p>
                <p className="font-medium text-gray-900 break-all">
                  {user?.email}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500">Phone Number</p>
                <p className="font-medium text-gray-900">{user?.phoneNumber}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-5">
            <Controller
              name="fullName"
              control={control}
              render={({ field }) => (
                <CustomInput
                  {...field}
                  label="Full Name"
                  name={field.name}
                  value={field.value || ""}
                  disabled={!!user?.fullName}
                  type="text"
                  placeholder="e.g. John Doe"
                  errorMessage={errors.fullName?.message}
                />
              )}
            />
            <Controller
              name="email"
              control={control}
              render={({ field }) => (
                <CustomInput
                  {...field}
                  label="Email Address"
                  name={field.name}
                  value={field.value || ""}
                  disabled={!!user?.email}
                  type="email"
                  placeholder="e.g. johndoe@gmail.com"
                  errorMessage={errors.email?.message}
                />
              )}
            />
            <Controller
              name="phoneNumber"
              control={control}
              render={({ field }) => (
                <CustomInput
                  {...field}
                  label="Phone Number"
                  name={field.name}
                  value={field.value || ""}
                  disabled={hasValidProfilePhone}
                  type="tel"
                  inputMode="tel"
                  placeholder="e.g. 08012345678"
                  errorMessage={errors.phoneNumber?.message}
                />
              )}
            />
          </div>
        )}

        <Controller
          name="homeAddress"
          control={control}
          render={({ field }) => (
            <TextArea
              {...field}
              label="Current Home Address"
              name={field.name}
              placeholder="e.g. 123 Main Street, Lekki, Lagos"
              errorMessage={errors.homeAddress?.message}
            />
          )}
        />
      </div>

      {/*
        [REVERT_LEGACY_LOAN_FIELD] Unrecommended fields removed from simplified flow.
        Uncomment Nationality, State of Origin, Religion, Next of Kin, and Upload Pictures below
        (and re-enable their Zod fields above) to restore the original Step 1 inputs.
      */}
      {/*
      <article className="md:flex gap-6">
        <Controller name="nationality" ... />
        <Controller name="stateOfOrigin" ... />
      </article>
      <article className="md:flex gap-6">
        <Controller name="religion" ... />
        <Controller name="nextOfKinName" ... />
      </article>
      <TitleWithHR title="Upload Pictures" className="mb-6" />
      <NewImagePreview ... />
      */}

      <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
        {isFirstStep && (
          <Link
            href={DASHBOARD_LOAN_ROUTE}
            className="inline-flex items-center justify-center rounded-md border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </Link>
        )}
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

export default LoanInfoForm;
