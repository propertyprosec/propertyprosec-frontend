"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";

import { useUser } from "@/hooks/useUser";
import { revalidateCurrentUser } from "@/actions/user";
import { updateUserProfile } from "@/services/user.service";
import { extractServerErrorMessage, showToaster } from "@/lib/general";

import type { IProfileFileInterface } from "@/interface/file";
import type { ICountry } from "@/interface/location";
import type { IUser } from "@/interface/user";

import CustomInput from "../inputs/CustomInput";
import PasswordInput from "../inputs/PasswordInput";
import CustomButton from "../buttons/CustomButton";
import Notifications from "../profiles/Notification";
import { AffiliateProfileSchema } from "@/store/schema/affiliateProfileSchema";
import UploadedDocDisplay from "../files/UploadedDocDisplay";
import { BankAccountFields, ChangeOtpPrompt } from "./ChangeOtpSection";
import {
  AccountSettingsHeader,
  ProfilePhotoField,
  SettingsSection,
} from "./AccountSettingsLayout";

interface Props {
  token: string;
  countries: ICountry[];
}

type FormData = z.infer<typeof AffiliateProfileSchema>;

const AffiliateProfileForm: React.FC<Props> = ({ token }) => {
  const { user, updateUser } = useUser();

  const [idCardFile, setIdCardFile] = useState<File[]>();
  const [passportFile, setPassportFile] = useState<File[]>();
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
  } = useForm<FormData>({
    resolver: zodResolver(AffiliateProfileSchema),
    defaultValues: {
      email: "",
      password: "",
      oldPassword: "",
      phoneNumber: "",
      confirmPassword: "",
      fullName: "",
      aboutBusiness: "",
      businessAddress: "",
      nin: "",
      bankName: "",
      bankAccountNumber: "",
      bankAccountName: "",
      changeOtp: "",
    },
  });

  const watchedPhone = watch("phoneNumber");
  const watchedBankName = watch("bankName");
  const watchedBankAccountNumber = watch("bankAccountNumber");

  const mutation = useMutation({
    mutationFn: updateUserProfile,
    onSuccess: (data) => {
      if (!data?.data) return;

      const userInfo = {
        ...user,
        ...data?.data,
      };
      setIdCardFile(undefined);
      setPassportFile(undefined);
      setValue("oldPassword", "");
      setValue("password", "");
      setValue("confirmPassword", "");
      setValue("changeOtp", "");
      updateUser(userInfo as IUser, token);
      revalidateCurrentUser().catch((error) => {
        console.error("Failed to revalidate user-info tag:", error);
      });
      showToaster("Profile updated successfully", "success");
    },
    onError: (error) => {
      const errorMessage =
        extractServerErrorMessage(error) || "An error occurred";
      showToaster(errorMessage, "destructive");
    },
  });

  useEffect(() => {
    if (!user) return;

    setValue("email", user.email || "");
    setValue("fullName", user.fullName || "");
    setValue("phoneNumber", user.phoneNumber || "");
    setValue("businessAddress", user.businessAddress || "");
    setValue("nin", user.nin || "");
    setValue("bankName", user.bankName || "");
    setValue("bankAccountNumber", user.bankAccountNumber || "");
    setValue("bankAccountName", user.bankAccountName || "");
  }, [user, setValue]);

  useEffect(() => {
    if (!user) return;

    const files = user.profileFiles || [];
    setUploadedIdCardFiles(
      files.filter((file) => file.fileCategory === "id_card")
    );
  }, [user]);

  const existingProfileImageUrl = useMemo(
    () =>
      user?.profileFiles?.find((file) => file.fileCategory === "profile_image")
        ?.fileUrl,
    [user?.profileFiles]
  );

  const onSubmit: SubmitHandler<FormData> = async (payload) => {
    if (!user) return;

    const formData = new FormData();

    Object.entries(payload).forEach(([key, value]) => {
      if (!value || key === "email") return;
      if (key === "phoneNumber" && value === (user.phoneNumber || "")) return;
      if (key === "aboutBusiness") {
        formData.append("meta", JSON.stringify({ aboutBusiness: value }));
      } else {
        formData.append(key, value);
      }
    });

    const appendFileList = (files: File[] | undefined, fieldName: string) => {
      if (files) {
        files.forEach((file) => formData.append(`${fieldName}[]`, file));
      }
    };

    appendFileList(idCardFile, "identificationCard");
    appendFileList(passportFile, "profileImage");

    try {
      await mutation.mutateAsync({ token, formData });
    } catch (error) {
      console.error("Profile update error:", error);
    }
  };

  const handleReset = () => {
    reset();
    setIdCardFile(undefined);
    setPassportFile(undefined);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <AccountSettingsHeader
        description="Manage your affiliate profile, verification documents, payout bank account, and password."
        userId={user?.id}
      />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Personal Information */}
        <SettingsSection
          title="Personal Information"
          description="Your name, contact details, and profile photo."
        >
          <ProfilePhotoField
            fullName={user?.fullName}
            userId={user?.id}
            existingImageUrl={existingProfileImageUrl}
            files={passportFile}
            setFiles={setPassportFile}
          />

          <div className="space-y-4">
            <Controller
              name="fullName"
              control={control}
              render={({ field }) => (
                <CustomInput
                  {...field}
                  label="Full Name"
                  type="text"
                  placeholder="Enter full name"
                  wrapperClassName="mb-0"
                  errorMessage={errors.fullName?.message}
                />
              )}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Controller
                name="email"
                control={control}
                render={({ field }) => (
                  <CustomInput
                    {...field}
                    label="Email Address"
                    type="email"
                    disabled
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
                    type="tel"
                    placeholder="Enter phone number"
                    wrapperClassName="mb-0"
                    errorMessage={errors.phoneNumber?.message}
                  />
                )}
              />
            </div>
          </div>
        </SettingsSection>

        {/* Verification Documents */}
        <SettingsSection
          title="Verification Documents"
          description="Upload a valid government-issued ID (PDF, PNG, or JPG up to 10MB)."
          className="pt-6 border-t border-gray-200"
        >
          <UploadedDocDisplay
            label="Means of Identification"
            description="National ID card, Driver's License, Voter's Card, or International Passport"
            uploadedFiles={uploadedIdCardFiles}
            files={idCardFile}
            setFiles={setIdCardFile}
            token={token}
          />
        </SettingsSection>

        {/* Business Info */}
        <SettingsSection
          title="Business Details"
          description="Your NIN and affiliate business information."
          className="pt-6 border-t border-gray-200"
        >
          <div className="space-y-4">
            <Controller
              name="nin"
              control={control}
              render={({ field }) => (
                <CustomInput
                  {...field}
                  label="NIN"
                  type="text"
                  placeholder="11-digit National Identity Number"
                  wrapperClassName="mb-0"
                  errorMessage={errors.nin?.message}
                />
              )}
            />

            <Controller
              name="aboutBusiness"
              control={control}
              render={({ field }) => (
                <CustomInput
                  {...field}
                  label="About Business"
                  type="text"
                  placeholder="Brief description of your business"
                  wrapperClassName="mb-0"
                  errorMessage={errors.aboutBusiness?.message}
                />
              )}
            />

            <Controller
              name="businessAddress"
              control={control}
              render={({ field }) => (
                <CustomInput
                  {...field}
                  label="Business Address"
                  type="text"
                  placeholder="Where is your business located?"
                  wrapperClassName="mb-0"
                  errorMessage={errors.businessAddress?.message}
                />
              )}
            />
          </div>
        </SettingsSection>

        {/* Bank Account Details */}
        <SettingsSection
          title="Bank Account"
          description="Payout bank account details for affiliate commissions."
          className="pt-6 border-t border-gray-200"
        >
          <div className="space-y-4">
            <BankAccountFields control={control} errors={errors} hideTitle />
            <ChangeOtpPrompt
              user={user}
              token={token}
              control={control}
              errors={errors}
              watchedPhone={watchedPhone}
              watchedBankName={watchedBankName}
              watchedBankAccountNumber={watchedBankAccountNumber}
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

export default AffiliateProfileForm;
