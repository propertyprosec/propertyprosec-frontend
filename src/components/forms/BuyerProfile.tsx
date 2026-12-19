"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";

import PasswordInput from "../inputs/PasswordInput";
import CustomInput from "../inputs/CustomInput";
import SelectInput from "../inputs/SelectInput";
import TextArea from "../inputs/TextArea";
import Notifications from "../profiles/Notification";
import CustomButton from "../buttons/CustomButton";
import UploadedDocDisplay from "../files/UploadedDocDisplay";
import { BuyerProfileSchema } from "@/store/schema/buyerProfileSchema";
import { extractServerErrorMessage, showToaster } from "@/lib/general";
import { useUser } from "@/hooks/useUser";
import { updateUserProfile } from "@/services/user.service";
import { appendFiles } from "@/lib/files";
import { ICountry } from "@/interface/location";
import { IProfileFileInterface } from "@/interface/file";
import { sortCountriesWithPriority } from "@/lib/location";
import { revalidateCurrentUser } from "@/actions/user";
import { ChangeOtpPrompt } from "./ChangeOtpSection";
import {
  AccountSettingsHeader,
  ProfilePhotoField,
  SettingsSection,
} from "./AccountSettingsLayout";

interface Props {
  countries: ICountry[];
}

const BuyerProfileForm = ({ countries }: Props) => {
  const { user, token, refetchUser } = useUser();
  const [files, setFiles] = useState<File[]>();
  const [IdCardFile, setIdCardFile] = useState<File[]>();
  const [uploadedIdCardFiles, setUploadedIdCardFiles] = useState<
    IProfileFileInterface[]
  >([]);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    watch,
    setValue,
    reset,
  } = useForm({
    resolver: zodResolver(BuyerProfileSchema),
    defaultValues: {
      email: "",
      password: "",
      oldPassword: "",
      phoneNumber: "",
      confirmPassword: "",
      fullName: "",
      nationality: "",
      stateOfResidence: "",
      cityOfResidence: "",
      homeAddress: "",
      changeOtp: "",
    },
  });

  const watchedPhone = watch("phoneNumber");

  useEffect(() => {
    setValue("email", user?.email || "");
    setValue("fullName", user?.fullName || "");
    setValue("phoneNumber", user?.phoneNumber || "");
    setValue("nationality", user?.nationality || "");
    setValue("stateOfResidence", user?.stateOfResidence || "");
    setValue("cityOfResidence", user?.cityOfResidence || "");
    setValue("homeAddress", user?.homeAddress || "");

    const idCards =
      user?.profileFiles?.filter((file) => file.fileCategory === "id_card") ||
      [];
    setUploadedIdCardFiles(idCards);
  }, [user, setValue]);

  const existingProfileImageUrl = useMemo(
    () =>
      user?.profileFiles?.find((file) => file.fileCategory === "profile_image")
        ?.fileUrl,
    [user?.profileFiles]
  );

  const mutation = useMutation({
    mutationFn: updateUserProfile,
    onSuccess: () => {
      setFiles(undefined);
      setIdCardFile(undefined);
      setValue("oldPassword", "");
      setValue("password", "");
      setValue("confirmPassword", "");
      setValue("changeOtp", "");
      revalidateCurrentUser().catch((error) => {
        console.error("Failed to revalidate user-info tag:", error);
      });
      refetchUser(token);
      showToaster("Profile updated successfully", "success");
    },
    onError: (error) => {
      const errorMessage =
        extractServerErrorMessage(error) || "An error occurred";
      showToaster(errorMessage, "destructive");
    },
  });

  const onSubmit: SubmitHandler<z.infer<typeof BuyerProfileSchema>> = async (
    payload
  ) => {
    if (!user || !user?.id || !token) return;

    const formData = new FormData();

    Object.keys(payload).forEach((key) => {
      const val = (payload as Record<string, any>)[key];
      if (!val || key === "email") return;
      if (key === "phoneNumber" && val === (user.phoneNumber || "")) return;
      formData.append(key, val);
    });

    if (IdCardFile && IdCardFile.length > 0) {
      appendFiles(formData, IdCardFile, "identificationCard");
    }

    if (files && files.length > 0) {
      appendFiles(formData, files, "profileImage");
    }

    try {
      await mutation.mutateAsync({ token, formData });
    } catch (error) {
      console.error("Profile update error:", error);
    }
  };

  const handleReset = () => {
    reset();
    setFiles(undefined);
    setIdCardFile(undefined);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <AccountSettingsHeader
        description="Update your personal details, identification documents, and account security settings."
        userId={user?.id}
      />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Personal Information */}
        <SettingsSection
          title="Personal Information"
          description="Your name, contact details, nationality, and profile photo."
        >
          <ProfilePhotoField
            fullName={user?.fullName}
            userId={user?.id}
            existingImageUrl={existingProfileImageUrl}
            files={files}
            setFiles={setFiles}
          />

          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Controller
                name="fullName"
                control={control}
                render={({ field }) => (
                  <CustomInput
                    {...field}
                    label="Full Name"
                    name={field.name}
                    type="text"
                    placeholder="Enter full name"
                    wrapperClassName="mb-0"
                    errorMessage={errors.fullName?.message}
                  />
                )}
              />
              <Controller
                name="nationality"
                control={control}
                render={({ field }) => (
                  <SelectInput
                    {...field}
                    formLabel="Nationality"
                    placeholder="Select country"
                    options={sortCountriesWithPriority(countries).map(
                      (country) => ({
                        label: country.name,
                        value: country.name,
                      })
                    )}
                    value={field.value}
                    onValueChange={field.onChange}
                    wrapperClassName="mb-0 w-full"
                    errorMessage={errors.nationality?.message}
                  />
                )}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Controller
                name="email"
                control={control}
                render={({ field }) => (
                  <CustomInput
                    {...field}
                    label="Email Address"
                    name={field.name}
                    disabled
                    type="email"
                    placeholder="Enter email"
                    wrapperClassName="mb-0"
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
                    type="tel"
                    placeholder="Enter phone number"
                    wrapperClassName="mb-0"
                    errorMessage={errors.phoneNumber?.message}
                  />
                )}
              />
            </div>

            <ChangeOtpPrompt
              user={user}
              token={token}
              control={control}
              errors={errors}
              watchedPhone={watchedPhone}
            />
          </div>
        </SettingsSection>

        {/* Verification Documents */}
        <SettingsSection
          title="Verification Documents"
          description="Upload a valid government-issued ID for buyer verification (PDF, PNG, or JPG up to 10MB)."
          className="pt-6 border-t border-gray-200"
        >
          <UploadedDocDisplay
            label="Means of Identification"
            description="National ID card, Driver's License, Voter's Card, or International Passport"
            uploadedFiles={uploadedIdCardFiles}
            files={IdCardFile}
            setFiles={setIdCardFile}
            token={token || ""}
          />
        </SettingsSection>

        {/* Address Details */}
        <SettingsSection
          title="Address Details"
          description="Your current residential state, city, and street address."
          className="pt-6 border-t border-gray-200"
        >
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Controller
                name="stateOfResidence"
                control={control}
                render={({ field }) => (
                  <CustomInput
                    {...field}
                    label="State"
                    name={field.name}
                    type="text"
                    placeholder="Enter state"
                    wrapperClassName="mb-0"
                    errorMessage={errors.stateOfResidence?.message}
                  />
                )}
              />
              <Controller
                name="cityOfResidence"
                control={control}
                render={({ field }) => (
                  <CustomInput
                    {...field}
                    label="City"
                    name={field.name}
                    type="text"
                    placeholder="Enter city"
                    wrapperClassName="mb-0"
                    errorMessage={errors.cityOfResidence?.message}
                  />
                )}
              />
            </div>

            <Controller
              name="homeAddress"
              control={control}
              render={({ field }) => (
                <TextArea
                  {...field}
                  label="Full Address"
                  name={field.name}
                  placeholder="Enter your full residential address"
                  wrapperClassName="mb-0"
                  errorMessage={errors.homeAddress?.message}
                />
              )}
            />
          </div>
        </SettingsSection>

        {/* Password */}
        <SettingsSection
          title="Password"
          description="Leave blank if you do not want to change your current password."
          className="pt-6 border-t border-gray-200"
        >
          <div className="space-y-4">
            <Controller
              name="oldPassword"
              control={control}
              render={({ field }) => (
                <PasswordInput
                  {...field}
                  label="Current Password"
                  name={field.name}
                  placeholder="Enter current password"
                  wrapperClassName="mb-0"
                  errorMessage={errors.oldPassword?.message}
                />
              )}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Controller
                name="password"
                control={control}
                render={({ field }) => (
                  <PasswordInput
                    {...field}
                    label="New Password"
                    name={field.name}
                    placeholder="Enter new password"
                    wrapperClassName="mb-0"
                    errorMessage={errors.password?.message}
                  />
                )}
              />
              <Controller
                name="confirmPassword"
                control={control}
                render={({ field }) => (
                  <PasswordInput
                    {...field}
                    label="Confirm New Password"
                    name={field.name}
                    placeholder="Confirm new password"
                    wrapperClassName="mb-0"
                    errorMessage={errors.confirmPassword?.message}
                  />
                )}
              />
            </div>
          </div>
        </SettingsSection>

        {/* Notifications */}
        <SettingsSection
          title="Notifications"
          description="Choose which email updates you want to receive."
          className="pt-6 border-t border-gray-200"
        >
          <Notifications />
        </SettingsSection>

        {/* Form Actions */}
        <div className="flex items-center justify-end gap-3 pt-5 border-t border-gray-200">
          <CustomButton
            type="button"
            variant="tertiary"
            onClick={handleReset}
            disabled={isSubmitting || mutation.isPending}
          >
            Cancel
          </CustomButton>
          <CustomButton
            type="submit"
            loading={isSubmitting || mutation.isPending}
          >
            Save changes
          </CustomButton>
        </div>
      </form>
    </div>
  );
};

export default BuyerProfileForm;
