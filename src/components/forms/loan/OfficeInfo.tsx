"use client";

import CustomButton from "@/components/buttons/CustomButton";
import CustomInput from "@/components/inputs/CustomInput";
import TextArea from "@/components/inputs/TextArea";
import TitleWithHR from "@/components/misc/TitleWithHR";
import { useQueryString } from "@/hooks/useQueryString";
import { useUser } from "@/hooks/useUser";
import { zodResolver } from "@hookform/resolvers/zod";
import React, { useEffect } from "react";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import {
  extractServerErrorMessage,
  showToaster,
  validateNigerianPhoneNumber,
} from "@/lib/general";
import { cn } from "@/lib/utils";
import { takeLoanApi } from "@/services/loan.service";
import { LOANSTEPS_ENUM } from "@/constants/general";
import { useLoanRequestStore, IOfficeInfo } from "@/store/state/loanStore";
import { revalidateCacheTags } from "@/actions/cache";

const OfficeInfoSchema = z.object({
  officeName: z.string().trim().min(2, { message: "Office name is required" }),
  employerName: z
    .string()
    .trim()
    .min(2, { message: "Employer name is required" }),
  positionInOffice: z
    .string()
    .trim()
    .min(2, { message: "Position in office is required" }),
  officeContact: z
    .string()
    .min(1, { message: "Office contact is required" })
    .refine(validateNigerianPhoneNumber, {
      message: "Please enter a valid Nigerian phone number (e.g. 08012345678)",
    }),
  officeAddress: z
    .string()
    .trim()
    .min(5, { message: "Office address must be at least 5 characters" }),
});

interface Props {
  token: string;
  disabled?: boolean;
  onNextStep?: () => void;
  onPrevStep?: () => void;
}

const OfficeInfoForm = ({ token, disabled, onNextStep, onPrevStep }: Props) => {
  const { setQueryParam } = useQueryString();
  const { user, token: sessionToken } = useUser();
  const authToken = token || sessionToken;

  const {
    addCompletedStep,
    officeName,
    setOfficeName,
    employerName,
    setEmployerName,
    positionInOffice,
    setPositionInOffice,
    officeContact,
    setOfficeContact,
    officeAddress,
    setOfficeAddress,
  } = useLoanRequestStore();

  const mutation = useMutation({
    mutationFn: takeLoanApi,
    onSuccess: (data) => {
      const stepData = data?.data as IOfficeInfo;
      if (stepData?.officeName) setOfficeName(stepData.officeName);
      if (stepData?.employerName) setEmployerName(stepData.employerName);
      if (stepData?.positionInOffice)
        setPositionInOffice(stepData.positionInOffice);
      if (stepData?.officeContact) setOfficeContact(stepData.officeContact);
      if (stepData?.officeAddress) setOfficeAddress(stepData.officeAddress);
      addCompletedStep(3);
      revalidateCacheTags(["user-loans"]).catch((error) => {
        console.error("Failed to revalidate user loan tags:", error);
      });
      showToaster("Office information saved successfully", "success");
      if (onNextStep) {
        onNextStep();
      } else {
        setQueryParam("step", LOANSTEPS_ENUM.OTHER_STEP_4);
      }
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
  } = useForm<z.infer<typeof OfficeInfoSchema>>({
    resolver: zodResolver(OfficeInfoSchema),
    defaultValues: {
      officeName: officeName || user?.businessName || "",
      employerName: employerName || "",
      positionInOffice: positionInOffice || "",
      officeContact: officeContact || "",
      officeAddress: officeAddress || user?.businessAddress || "",
    },
  });

  useEffect(() => {
    const resolvedOfficeName = officeName || user?.businessName || "";
    const resolvedOfficeAddress = officeAddress || user?.businessAddress || "";
    if (!dirtyFields.officeName && resolvedOfficeName) {
      setValue("officeName", resolvedOfficeName);
    }
    if (!dirtyFields.officeAddress && resolvedOfficeAddress) {
      setValue("officeAddress", resolvedOfficeAddress);
    }
    if (!dirtyFields.employerName && employerName) {
      setValue("employerName", employerName);
    }
    if (!dirtyFields.positionInOffice && positionInOffice) {
      setValue("positionInOffice", positionInOffice);
    }
    if (!dirtyFields.officeContact && officeContact) {
      setValue("officeContact", officeContact);
    }
  }, [
    user,
    officeName,
    officeAddress,
    employerName,
    positionInOffice,
    officeContact,
    dirtyFields,
    setValue,
  ]);

  const onSubmit: SubmitHandler<z.infer<typeof OfficeInfoSchema>> = async (
    payload
  ) => {
    if (disabled) {
      showToaster("Please complete previous steps first", "destructive");
      return;
    }

    const formData = new FormData();
    Object.entries(payload).forEach(([field, value]) => {
      formData.append(field, String(value).trim());
    });

    setOfficeName(payload.officeName);
    setEmployerName(payload.employerName);
    setPositionInOffice(payload.positionInOffice);
    setOfficeContact(payload.officeContact);
    setOfficeAddress(payload.officeAddress);

    mutation.mutate({ formData, token: authToken, step: "3" });
  };

  const goToPreviousStep = () => {
    if (onPrevStep) {
      onPrevStep();
    } else {
      setQueryParam("step", "2");
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className={cn(
        "bg-white rounded-[0.375rem] border-[0.6px] p-6",
        disabled && "opacity-60 pointer-events-none"
      )}
    >
      <TitleWithHR title="Office Info" className="mb-6 text-left" />

      <Controller
        name="officeName"
        control={control}
        render={({ field }) => (
          <CustomInput
            {...field}
            label="Office Name"
            name={field.name}
            type="text"
            placeholder="Enter your office name"
            wrapperClassName="mb-6"
            errorMessage={errors.officeName?.message}
          />
        )}
      />

      <Controller
        name="employerName"
        control={control}
        render={({ field }) => (
          <CustomInput
            {...field}
            label="Employer Name"
            name={field.name}
            type="text"
            placeholder="Enter your employer's name"
            wrapperClassName="mb-6"
            errorMessage={errors.employerName?.message}
          />
        )}
      />

      <article className="md:flex gap-6">
        <Controller
          name="positionInOffice"
          control={control}
          render={({ field }) => (
            <CustomInput
              {...field}
              label="Position in Office"
              name={field.name}
              type="text"
              placeholder="Enter your position in office"
              wrapperClassName="mb-6 md:w-1/2"
              errorMessage={errors.positionInOffice?.message}
            />
          )}
        />
        <Controller
          name="officeContact"
          control={control}
          render={({ field }) => (
            <CustomInput
              {...field}
              label="Office Contact Number"
              name={field.name}
              type="tel"
              inputMode="tel"
              placeholder="e.g. 08012345678"
              wrapperClassName="mb-6 md:w-1/2"
              errorMessage={errors.officeContact?.message}
            />
          )}
        />
      </article>
      <Controller
        name="officeAddress"
        control={control}
        render={({ field }) => (
          <TextArea
            {...field}
            label="Office Address"
            name={field.name}
            placeholder="eg 123, Main Street, Lagos"
            wrapperClassName="mb-6"
            errorMessage={errors.officeAddress?.message}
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

export default OfficeInfoForm;
