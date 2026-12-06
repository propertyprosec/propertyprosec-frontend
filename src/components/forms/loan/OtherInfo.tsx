"use client";

import CustomButton from "@/components/buttons/CustomButton";
import NewImagePreview from "@/components/files/NewImagePreview";
import CustomInput from "@/components/inputs/CustomInput";
import TextArea from "@/components/inputs/TextArea";
import TitleWithHR from "@/components/misc/TitleWithHR";
import { useQueryString } from "@/hooks/useQueryString";
import { useUser } from "@/hooks/useUser";
import { SelectedImagePreview } from "@/interface/image";
import { zodResolver } from "@hookform/resolvers/zod";
import React, { useEffect, useState } from "react";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { takeLoanApi } from "@/services/loan.service";
import { useLoanRequestStore, ILoanDetails } from "@/store/state/loanStore";
import { LOANSTEPS_ENUM } from "@/constants/general";
import { extractServerErrorMessage, showToaster } from "@/lib/general";
import { cn } from "@/lib/utils";
import { revalidateCacheTags } from "@/actions/cache";

const OtherInfoSchema = z.object({
  noOfRooms: z
    .string()
    .min(1, { message: "Number of rooms is required" })
    .refine((val) => Number(val) >= 1, {
      message: "Number of rooms must be at least 1",
    }),
  noOfYears: z
    .string()
    .min(1, { message: "Number of years is required" })
    .refine((val) => Number(val) >= 0, {
      message: "Number of years cannot be negative",
    }),
  reasonForLoanRequest: z
    .string()
    .trim()
    .min(10, {
      message: "Reason must be at least 10 characters",
    })
    .max(255, { message: "Reason cannot exceed 255 characters" }),
});

interface Props {
  token: string;
  disabled?: boolean;
  onNextStep?: () => void;
  onPrevStep?: () => void;
}

const OtherInfoForm = ({ token, disabled, onNextStep, onPrevStep }: Props) => {
  const { setQueryParam } = useQueryString();
  const { token: sessionToken } = useUser();
  const authToken = token || sessionToken;
  const [files, setFiles] = useState<File[] | undefined>(undefined);
  const [selectedPhoto, setSelectedPhoto] =
    useState<SelectedImagePreview | null>(null);
  const [fileErrMessage, setFileErrMessage] = useState<string>("");

  const {
    addCompletedStep,
    noOfRooms,
    setNoOfRooms,
    noOfYears,
    setNoOfYears,
    reasonForLoanRequest,
    setReasonForLoanRequest,
  } = useLoanRequestStore();

  const mutation = useMutation({
    mutationFn: takeLoanApi,
    onSuccess: (data) => {
      const stepData = data?.data as ILoanDetails;
      if (stepData?.noOfRooms) setNoOfRooms(stepData.noOfRooms);
      if (stepData?.noOfYears) setNoOfYears(stepData.noOfYears);
      if (stepData?.reasonForLoanRequest) {
        setReasonForLoanRequest(stepData.reasonForLoanRequest);
      }
      addCompletedStep(4);
      revalidateCacheTags(["user-loans"]).catch((error) => {
        console.error("Failed to revalidate user loan tags:", error);
      });
      showToaster("Other information saved successfully", "success");
      if (onNextStep) {
        onNextStep();
      } else {
        setQueryParam("step", LOANSTEPS_ENUM.LANDLORD_STEP_5);
      }
    },
    onError: (error) => {
      showToaster(extractServerErrorMessage(error), "destructive");
    },
  });

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, dirtyFields },
  } = useForm<z.infer<typeof OtherInfoSchema>>({
    resolver: zodResolver(OtherInfoSchema),
    defaultValues: {
      noOfRooms: noOfRooms || "",
      noOfYears: noOfYears || "",
      reasonForLoanRequest: reasonForLoanRequest || "",
    },
  });

  useEffect(() => {
    if (!dirtyFields.noOfRooms && noOfRooms) setValue("noOfRooms", noOfRooms);
    if (!dirtyFields.noOfYears && noOfYears) setValue("noOfYears", noOfYears);
    if (!dirtyFields.reasonForLoanRequest && reasonForLoanRequest) {
      setValue("reasonForLoanRequest", reasonForLoanRequest);
    }
  }, [noOfRooms, noOfYears, reasonForLoanRequest, dirtyFields, setValue]);

  const onSubmit: SubmitHandler<z.infer<typeof OtherInfoSchema>> = async (
    payload
  ) => {
    if (disabled) {
      showToaster("Please complete previous steps first", "destructive");
      return;
    }

    if (!files || files.length < 1) {
      setFileErrMessage("Please upload at least one image");
      showToaster("Please upload at least one image", "destructive");
      return;
    }

    setFileErrMessage("");
    const formData = new FormData();
    Object.entries(payload).forEach(([field, value]) => {
      formData.append(field, String(value).trim());
    });

    files.forEach((file) => {
      formData.append("files[]", file);
    });

    setNoOfRooms(payload.noOfRooms);
    setNoOfYears(payload.noOfYears);
    setReasonForLoanRequest(payload.reasonForLoanRequest);

    mutation.mutate({ formData, token: authToken, step: "4" });
  };

  const goToPreviousStep = () => {
    if (onPrevStep) {
      onPrevStep();
    } else {
      setQueryParam("step", "3");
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
      <TitleWithHR title="Other Info" className="mb-6 text-left" />

      <Controller
        name="noOfRooms"
        control={control}
        render={({ field }) => (
          <CustomInput
            {...field}
            label="How many rooms are you occupying?"
            name={field.name}
            value={field.value || ""}
            onChange={(e) => field.onChange(e.target.value.replace(/\D/g, ""))}
            type="text"
            inputMode="numeric"
            placeholder="eg 3"
            wrapperClassName="mb-6"
            errorMessage={errors.noOfRooms?.message}
          />
        )}
      />

      <Controller
        name="noOfYears"
        control={control}
        render={({ field }) => (
          <CustomInput
            {...field}
            label="How many years have you lived in your current residence?"
            name={field.name}
            value={field.value || ""}
            onChange={(e) => field.onChange(e.target.value.replace(/\D/g, ""))}
            type="text"
            inputMode="numeric"
            placeholder="eg 2"
            wrapperClassName="mb-6"
            errorMessage={errors.noOfYears?.message}
          />
        )}
      />

      <Controller
        name="reasonForLoanRequest"
        control={control}
        render={({ field }) => (
          <TextArea
            {...field}
            label="Why are you requesting for a loan?"
            name={field.name}
            maxLength={255}
            placeholder="Enter your reason for requesting a loan (at least 10 characters)"
            wrapperClassName="mb-6"
            errorMessage={errors.reasonForLoanRequest?.message}
          />
        )}
      />

      <TitleWithHR
        title="Upload your current apartment"
        className="mb-6 text-left"
      />

      <article className="mb-6">
        <span className="mb-2 font-medium text-grey6 text-sm block">
          Upload front, living room, road that leads to your house and landmark
        </span>
        <NewImagePreview
          existingImages={null}
          format="multiple"
          name="files"
          files={files || []}
          setFiles={setFiles}
          selectedPhoto={selectedPhoto as SelectedImagePreview}
          setSelectedPhoto={setSelectedPhoto}
          fileType="image"
          errorMessage={fileErrMessage}
        />
      </article>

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

export default OtherInfoForm;
