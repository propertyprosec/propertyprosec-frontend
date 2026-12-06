"use client";

import CustomButton from "@/components/buttons/CustomButton";
import CustomInput from "@/components/inputs/CustomInput";
import SelectInput from "@/components/inputs/SelectInput";
import TextArea from "@/components/inputs/TextArea";
import TitleWithHR from "@/components/misc/TitleWithHR";
import { useQueryString } from "@/hooks/useQueryString";
import { useUser } from "@/hooks/useUser";
import { zodResolver } from "@hookform/resolvers/zod";
import React, { useEffect, useState } from "react";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import { z } from "zod";
import { cn } from "@/lib/utils";
import { ILandlordInfo, useLoanRequestStore } from "@/store/state/loanStore";
import { takeLoanApi } from "@/services/loan.service";
import {
  extractServerErrorMessage,
  showToaster,
  validateNigerianPhoneNumber,
} from "@/lib/general";
import { useMutation } from "@tanstack/react-query";
import { LOANSTEPS_ENUM } from "@/constants/general";
import { LOAN_FLOW_CONFIG } from "@/constants/loanConfig";
import { revalidateCacheTags } from "@/actions/cache";

const KNOWN_BANKS = LOAN_FLOW_CONFIG.nigerianBanks.filter(
  (bank) => bank !== "Other"
);

const LandlordInfoSchema = z.object({
  landlordName: z
    .string()
    .trim()
    .min(2, { message: "Landlord name is required" }),
  landlordBankName: z
    .string()
    .trim()
    .min(2, { message: "Bank name is required" }),
  landlordAccountNumber: z
    .string()
    .trim()
    .regex(/^\d{10}$/, {
      message: "Account number must be exactly 10 digits",
    }),
  landlordAddress: z
    .string()
    .trim()
    .min(5, { message: "Landlord address must be at least 5 characters" }),
  phoneNumber: z
    .string()
    .min(1, { message: "Phone number is required" })
    .refine(validateNigerianPhoneNumber, {
      message:
        "Please enter a valid Nigerian phone number (e.g., 08012345678, +2348012345678, or 2348012345678)",
    }),
});

interface Props {
  token: string;
  disabled?: boolean;
  onNextStep?: () => void;
  onPrevStep?: () => void;
}

const LandlordInfoForm = ({
  token,
  disabled,
  onNextStep,
  onPrevStep,
}: Props) => {
  const { setQueryParam } = useQueryString();
  const { token: sessionToken } = useUser();
  const authToken = token || sessionToken;
  const [useCustomBank, setUseCustomBank] = useState(false);

  const {
    addCompletedStep,
    landlordName,
    setLandlordName,
    landlordBankName,
    setLandlordBankName,
    landlordAccountNumber,
    setLandlordAccountNumber,
    landlordAddress,
    setLandlordAddress,
    landlordPhoneNumber,
    setLandlordPhoneNumber,
  } = useLoanRequestStore();

  const mutation = useMutation({
    mutationFn: takeLoanApi,
    onSuccess: (data) => {
      const stepData = data?.data as ILandlordInfo;
      if (stepData?.landlordName) setLandlordName(stepData.landlordName);
      if (stepData?.landlordBankName)
        setLandlordBankName(stepData.landlordBankName);
      if (stepData?.landlordAccountNumber) {
        setLandlordAccountNumber(stepData.landlordAccountNumber);
      }
      if (stepData?.landlordAddress)
        setLandlordAddress(stepData.landlordAddress);
      if (stepData?.landlordPhoneNumber) {
        setLandlordPhoneNumber(stepData.landlordPhoneNumber);
      }
      addCompletedStep(5);
      revalidateCacheTags(["user-loans"]).catch((error) => {
        console.error("Failed to revalidate user loan tags:", error);
      });
      showToaster("Landlord information saved successfully", "success");
      if (onNextStep) {
        onNextStep();
      } else {
        setQueryParam("step", LOANSTEPS_ENUM.GUARANTOR_STEP_6);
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
  } = useForm<z.infer<typeof LandlordInfoSchema>>({
    resolver: zodResolver(LandlordInfoSchema),
    defaultValues: {
      landlordName: landlordName || "",
      landlordBankName: landlordBankName || "",
      landlordAccountNumber: landlordAccountNumber || "",
      landlordAddress: landlordAddress || "",
      phoneNumber: landlordPhoneNumber || "",
    },
  });

  const watchedBankName = watch("landlordBankName");

  useEffect(() => {
    if (!dirtyFields.landlordName && landlordName) {
      setValue("landlordName", landlordName);
    }
    if (!dirtyFields.landlordBankName && landlordBankName) {
      setValue("landlordBankName", landlordBankName);
      if (!KNOWN_BANKS.includes(landlordBankName as any)) {
        setUseCustomBank(true);
      }
    }
    if (!dirtyFields.landlordAccountNumber && landlordAccountNumber) {
      setValue("landlordAccountNumber", landlordAccountNumber);
    }
    if (!dirtyFields.landlordAddress && landlordAddress) {
      setValue("landlordAddress", landlordAddress);
    }
    if (!dirtyFields.phoneNumber && landlordPhoneNumber) {
      setValue("phoneNumber", landlordPhoneNumber);
    }
  }, [
    landlordName,
    landlordBankName,
    landlordAccountNumber,
    landlordAddress,
    landlordPhoneNumber,
    dirtyFields,
    setValue,
  ]);

  const onSubmit: SubmitHandler<z.infer<typeof LandlordInfoSchema>> = async (
    payload
  ) => {
    if (disabled) {
      showToaster("Please complete previous steps first", "destructive");
      return;
    }

    const formData = new FormData();
    Object.entries(payload).forEach(([field, value]) => {
      if (field === "phoneNumber") {
        formData.append("landlordPhoneNumber", String(value).trim());
      } else {
        formData.append(field, String(value).trim());
      }
    });

    setLandlordName(payload.landlordName);
    setLandlordBankName(payload.landlordBankName);
    setLandlordAccountNumber(payload.landlordAccountNumber);
    setLandlordAddress(payload.landlordAddress);
    setLandlordPhoneNumber(payload.phoneNumber);

    mutation.mutate({ formData, token: authToken, step: "5" });
  };

  const goToPreviousStep = () => {
    if (onPrevStep) {
      onPrevStep();
    } else {
      setQueryParam("step", "4");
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
        "bg-white rounded-[0.375rem] border-[0.6px] p-6",
        disabled && "opacity-60 pointer-events-none"
      )}
    >
      <TitleWithHR
        title="Current Landlord Details"
        className="mb-6 text-left"
      />

      <article className="md:flex gap-6">
        <Controller
          name="landlordName"
          control={control}
          render={({ field }) => (
            <CustomInput
              {...field}
              label="Landlord Name"
              name={field.name}
              placeholder="eg Mr. John Doe"
              wrapperClassName="mb-6 md:w-1/2"
              errorMessage={errors.landlordName?.message}
            />
          )}
        />
        <Controller
          name="phoneNumber"
          control={control}
          render={({ field }) => (
            <CustomInput
              {...field}
              label="Landlord Phone Number"
              name={field.name}
              type="tel"
              inputMode="tel"
              placeholder="eg 08012345678"
              wrapperClassName="mb-6 md:w-1/2"
              errorMessage={errors.phoneNumber?.message}
            />
          )}
        />
      </article>
      <article className="md:flex gap-6">
        <div className="mb-6 md:w-1/2 space-y-3">
          <SelectInput
            formLabel="Landlord Bank Name"
            name="landlordBankSelect"
            value={selectDropdownValue}
            placeholder="Select landlord bank"
            options={LOAN_FLOW_CONFIG.nigerianBanks.map((bank) => ({
              label: bank,
              value: bank,
            }))}
            onValueChange={(value) => {
              if (value === "Other") {
                setUseCustomBank(true);
                if (KNOWN_BANKS.includes(watchedBankName as any)) {
                  setValue("landlordBankName", "", { shouldDirty: true });
                }
              } else {
                setUseCustomBank(false);
                setValue("landlordBankName", value, {
                  shouldValidate: true,
                  shouldDirty: true,
                });
              }
            }}
            errorMessage={
              !useCustomBank ? errors.landlordBankName?.message : undefined
            }
          />
          {(useCustomBank ||
            (watchedBankName &&
              !KNOWN_BANKS.includes(watchedBankName as any))) && (
            <Controller
              name="landlordBankName"
              control={control}
              render={({ field }) => (
                <CustomInput
                  {...field}
                  label="Specify Landlord Bank Name"
                  name={field.name}
                  placeholder="eg First Bank"
                  errorMessage={errors.landlordBankName?.message}
                />
              )}
            />
          )}
        </div>
        <Controller
          name="landlordAccountNumber"
          control={control}
          render={({ field }) => (
            <CustomInput
              {...field}
              label="Landlord Account Number"
              name={field.name}
              value={field.value || ""}
              onChange={(e) =>
                field.onChange(e.target.value.replace(/\D/g, "").slice(0, 10))
              }
              type="text"
              inputMode="numeric"
              maxLength={10}
              placeholder="eg 0123456789"
              wrapperClassName="mb-6 md:w-1/2"
              errorMessage={errors.landlordAccountNumber?.message}
            />
          )}
        />
      </article>
      <Controller
        name="landlordAddress"
        control={control}
        render={({ field }) => (
          <TextArea
            {...field}
            label="Landlord Address"
            name={field.name}
            placeholder="eg 123, Main Street, Lagos"
            wrapperClassName="mb-6"
            errorMessage={errors.landlordAddress?.message}
          />
        )}
      />

      <article className="mb-6 flex flex-col-reverse md:flex-row md:justify-end gap-3">
        <CustomButton
          type="button"
          variant="tertiary"
          onClick={goToPreviousStep}
        >
          Back
        </CustomButton>
        <CustomButton
          className="mb-2 md:mb-0"
          type="submit"
          loading={mutation.isPending}
        >
          Next
        </CustomButton>
      </article>
    </form>
  );
};

export default LandlordInfoForm;
