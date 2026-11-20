"use client";

import React from "react";
import CustomButton from "../buttons/CustomButton";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import SelectInput from "../inputs/SelectInput";
import { formStyle } from "@/lib/authSharedStyles";
import { extractServerErrorMessage, showToaster } from "@/lib/general";
import { CompleteProfileSchema } from "@/store/schema/auth";
import { z } from "zod";
import CustomInput from "../inputs/CustomInput";
import { userRoles } from "@/store/data/user";
import { useAuth } from "@/hooks/useAuth";
import { IUserRole } from "@/interface/user";
import { useMutation } from "@tanstack/react-query";
import { completeRegisterionApi } from "@/services/auth.service";
import { AccessToken } from "@/interface/auth";

interface Props {
  email: string;
}
const CompleteProfile = (props: Props) => {
  const { login } = useAuth();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(CompleteProfileSchema),
    defaultValues: {
      phoneNumber: "",
      role: "" as IUserRole,
    },
  });

  const mutation = useMutation({
    mutationFn: completeRegisterionApi,
    onSuccess: async (data) => {
      const tokenPayload = (data?.data || (data as any)?.token) as AccessToken;
      await login(tokenPayload);
    },
    onError: (error) => {
      console.log("error", error);
      showToaster(extractServerErrorMessage(error), "destructive");
    },
  });

  const onSubmit: SubmitHandler<z.infer<typeof CompleteProfileSchema>> = async (
    data
  ) => {
    try {
      const formData = new FormData();
      formData.append("phoneNumber", data.phoneNumber);
      formData.append("role", data.role);
      formData.append("email", props.email);
      await mutation.mutateAsync({ formData });
    } catch (error) {
      console.log("error", error);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={formStyle}>
      <div className="mb-7 text-center">
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
          Complete your profile
        </h1>
        <p className="text-sm text-gray-500 mt-1.5">
          Select your account role and add your phone number to finish setting up your account.
        </p>
      </div>

      <div className="space-y-5 mb-6">
        <Controller
          name="role"
          control={control}
          render={({ field }) => (
            <SelectInput
              inputProps={{ ...field }}
              name={field.name}
              formLabel="Account Type"
              placeholder="Select your role"
              value={field.value || ""}
              options={userRoles}
              onValueChange={(value) => {
                field.onChange(value);
              }}
              wrapperClassName="w-full"
              errorMessage={errors.role?.message}
            />
          )}
        />

        <Controller
          name="phoneNumber"
          control={control}
          render={({ field }) => (
            <CustomInput
              {...field}
              label="Phone number"
              name={field.name}
              type="tel"
              placeholder="Enter phone number"
              errorMessage={errors.phoneNumber?.message}
            />
          )}
        />
      </div>

      <CustomButton
        className="w-full h-11 font-semibold"
        type="submit"
        loading={mutation.isPending || isSubmitting}
        loadingText="Saving..."
      >
        Continue
      </CustomButton>
    </form>
  );
};

export default CompleteProfile;
