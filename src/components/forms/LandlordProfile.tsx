"use client";

import React, { useEffect, useState, useMemo } from "react";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";

import { useUser } from "@/hooks/useUser";
import { revalidateCurrentUser } from "@/actions/user";
import { updateUserProfile } from "@/services/user.service";
import { extractServerErrorMessage, showToaster } from "@/lib/general";
import { LandlordProfileSchema } from "@/store/schema/landlordProfileSchema";

import type { IProfileFileInterface } from "@/interface/file";
import type { ICountry } from "@/interface/location";
import { sortCountriesWithPriority } from "@/lib/location";

import CustomInput from "../inputs/CustomInput";
import SelectInput from "../inputs/SelectInput";
import PasswordInput from "../inputs/PasswordInput";
import CustomButton from "../buttons/CustomButton";
import Notifications from "../profiles/Notification";
import UploadedDocDisplay from "../files/UploadedDocDisplay";
import { appendFiles } from "@/lib/files";
import { BankAccountFields, ChangeOtpPrompt } from "./ChangeOtpSection";
import {
  AccountSettingsHeader,
  ProfilePhotoField,
  SettingsSection,
} from "./AccountSettingsLayout";

interface LandlordProfileFormProps {
  token: string;
  countries: ICountry[];
}

type FormData = z.infer<typeof LandlordProfileSchema>;

const LandlordProfileForm: React.FC<LandlordProfileFormProps> = ({
  token,
  countries,
}) => {
  const { user, refetchUser } = useUser();

  const [contractApprovalFile, setContractApprovalFile] = useState<File[]>();
  const [idCardFile, setIdCardFile] = useState<File[]>();
  const [passportFile, setPassportFile] = useState<File[]>();
  const [powerOfAttorneyFile, setPowerOfAttorneyFile] = useState<File[]>();

  const [uploadedPowerOfAttorneyFiles, setUploadedPowerOfAttorneyFiles] =
    useState<IProfileFileInterface[]>([]);
  const [uploadedContractApprovalFiles, setUploadedContractApprovalFiles] =
    useState<IProfileFileInterface[]>([]);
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
    resolver: zodResolver(LandlordProfileSchema),
    defaultValues: {
      email: "",
      password: "",
      oldPassword: "",
      phoneNumber: "",
      confirmPassword: "",
      fullName: "",
      businessName: "",
      businessRegNo: "",
      businessAddress: "",
      stateOfResidence: "",
      cityOfResidence: "",
      homeAddress: "",
      nin: "",
      nationality: "",
      stateOfOrigin: "",
      bankName: "",
      bankAccountNumber: "",
      bankAccountName: "",
      changeOtp: "",
    },
  });

  const nationalityValue = watch("nationality");
  const watchedStateOfResidence = watch("stateOfResidence");
  const watchedPhone = watch("phoneNumber");
  const watchedBankName = watch("bankName");
  const watchedBankAccountNumber = watch("bankAccountNumber");

  const mutation = useMutation({
    mutationFn: updateUserProfile,
    onSuccess: () => {
      setContractApprovalFile(undefined);
      setIdCardFile(undefined);
      setPowerOfAttorneyFile(undefined);
      setPassportFile(undefined);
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

  const statesOfOrigin = useMemo(() => {
    if (!nationalityValue) return [];
    const ctry = countries.find(
      (c) =>
        String(c.id) === nationalityValue ||
        c.name.toLowerCase() === nationalityValue.toLowerCase()
    );
    return ctry?.states || [];
  }, [nationalityValue, countries]);

  const statesOfResidence = useMemo(() => {
    const nigeria = countries.find((c) => c.name.includes("Nigeria"));
    return nigeria?.states || [];
  }, [countries]);

  const citiesOfResidence = useMemo(() => {
    if (!watchedStateOfResidence) return [];
    const matchedState = statesOfResidence.find(
      (s) =>
        String(s.id) === String(watchedStateOfResidence) ||
        s.name.toLowerCase() === String(watchedStateOfResidence).toLowerCase()
    );
    return matchedState?.cities || [];
  }, [watchedStateOfResidence, statesOfResidence]);

  useEffect(() => {
    if (!user) return;

    setValue("email", user.email || "");
    setValue("fullName", user.fullName || "");
    setValue("phoneNumber", user.phoneNumber || "");
    setValue("stateOfResidence", user.stateOfResidence || "");
    setValue("cityOfResidence", user.cityOfResidence || "");
    setValue("homeAddress", user.homeAddress || "");
    setValue("businessName", user.businessName || "");
    setValue("businessRegNo", user.businessRegNo || "");
    setValue("businessAddress", user.businessAddress || "");
    setValue("nin", user.nin || "");
    setValue("nationality", user.nationality || "");
    setValue("stateOfOrigin", user.stateOfOrigin || "");
    setValue("bankName", user.bankName || "");
    setValue("bankAccountNumber", user.bankAccountNumber || "");
    setValue("bankAccountName", user.bankAccountName || "");
  }, [user, setValue]);

  useEffect(() => {
    if (!user) return;

    const files = user.profileFiles || [];

    setUploadedPowerOfAttorneyFiles(
      files.filter((file) => file.fileCategory === "power_of_attorney")
    );
    setUploadedIdCardFiles(
      files.filter((file) => file.fileCategory === "id_card")
    );
    setUploadedContractApprovalFiles(
      files.filter((file) => file.fileCategory === "approval_agreement")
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
      formData.append(key, value);
    });

    appendFiles(formData, contractApprovalFile, "approvalAgreement");
    appendFiles(formData, idCardFile, "identificationCard");
    appendFiles(formData, powerOfAttorneyFile, "powerOfAttorney");
    appendFiles(formData, passportFile, "profileImage");

    try {
      await mutation.mutateAsync({ token, formData });
    } catch (error) {
      console.error("Profile update error:", error);
    }
  };

  const handleReset = () => {
    reset();
    setContractApprovalFile(undefined);
    setIdCardFile(undefined);
    setPowerOfAttorneyFile(undefined);
    setPassportFile(undefined);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <AccountSettingsHeader
        description="Manage your personal details, verification documents, business profile, and security settings."
        userId={user?.id}
      />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Personal Details */}
        <SettingsSection
          title="Personal Information"
          description="Your legal name, contact information, and profile photo."
        >
          <ProfilePhotoField
            fullName={user?.fullName}
            userId={user?.id}
            existingImageUrl={existingProfileImageUrl}
            files={passportFile}
            setFiles={setPassportFile}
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
                    type="text"
                    placeholder="Enter full name"
                    wrapperClassName="mb-0"
                    errorMessage={errors.fullName?.message}
                  />
                )}
              />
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
            </div>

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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Controller
                name="nationality"
                control={control}
                render={({ field }) => (
                  <SelectInput
                    {...field}
                    formLabel="Nationality"
                    placeholder="Select your country"
                    value={field.value || ""}
                    options={sortCountriesWithPriority(countries).map(
                      (country) => ({
                        label: country.name,
                        value: String(country.id),
                      })
                    )}
                    onValueChange={field.onChange}
                    wrapperClassName="mb-0 w-full"
                  />
                )}
              />
              <Controller
                name="stateOfOrigin"
                control={control}
                render={({ field }) => (
                  <SelectInput
                    {...field}
                    formLabel="State of Origin"
                    placeholder="Select your state"
                    value={field.value || ""}
                    options={statesOfOrigin.map((state) => ({
                      label: state.name,
                      value: state.id,
                    }))}
                    disabled={!nationalityValue}
                    onValueChange={field.onChange}
                    wrapperClassName="mb-0 w-full"
                  />
                )}
              />
            </div>
          </div>
        </SettingsSection>

        {/* Verification Documents */}
        <SettingsSection
          title="Verification Documents"
          description="Upload clear copies of your identification and authorization documents (PDF, PNG, or JPG up to 10MB)."
          className="pt-6 border-t border-gray-200"
        >
          <div className="divide-y divide-gray-100 space-y-5">
            <UploadedDocDisplay
              label="Means of Identification"
              description="National ID card, Driver's License, Voter's Card, or International Passport"
              uploadedFiles={uploadedIdCardFiles}
              files={idCardFile}
              setFiles={setIdCardFile}
              token={token}
            />

            <UploadedDocDisplay
              label="Approval Agreement"
              description="Signed platform or property listing approval agreement"
              uploadedFiles={uploadedContractApprovalFiles}
              files={contractApprovalFile}
              setFiles={setContractApprovalFile}
              token={token}
              className="pt-5"
            />

            <UploadedDocDisplay
              label="Power of Attorney"
              description="Legal authorization document if managing properties on behalf of an owner"
              uploadedFiles={uploadedPowerOfAttorneyFiles}
              files={powerOfAttorneyFile}
              setFiles={setPowerOfAttorneyFile}
              token={token}
              className="pt-5"
            />
          </div>
        </SettingsSection>

        {/* Business & Address Details */}
        <SettingsSection
          title="Business & Address"
          description="Your registered business details and current residential location."
          className="pt-6 border-t border-gray-200"
        >
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Controller
                name="businessName"
                control={control}
                render={({ field }) => (
                  <CustomInput
                    {...field}
                    label="Business Name"
                    type="text"
                    placeholder="Enter business name"
                    wrapperClassName="mb-0"
                    errorMessage={errors.businessName?.message}
                  />
                )}
              />
              <Controller
                name="businessRegNo"
                control={control}
                render={({ field }) => (
                  <CustomInput
                    {...field}
                    label="Registration Number"
                    type="text"
                    placeholder="e.g. RC123456"
                    wrapperClassName="mb-0"
                    errorMessage={errors.businessRegNo?.message}
                  />
                )}
              />
            </div>

            <Controller
              name="businessAddress"
              control={control}
              render={({ field }) => (
                <CustomInput
                  {...field}
                  label="Business Address"
                  type="text"
                  placeholder="Enter business street address"
                  wrapperClassName="mb-0"
                  errorMessage={errors.businessAddress?.message}
                />
              )}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-gray-100">
              <Controller
                name="stateOfResidence"
                control={control}
                render={({ field }) => (
                  <SelectInput
                    {...field}
                    formLabel="State of Residence"
                    placeholder="Select state"
                    value={field.value || ""}
                    options={statesOfResidence.map((state) => ({
                      label: state.name,
                      value: state.id,
                    }))}
                    onValueChange={(value) => {
                      field.onChange(value);
                      setValue("cityOfResidence", "");
                    }}
                    wrapperClassName="mb-0"
                    errorMessage={errors.stateOfResidence?.message}
                  />
                )}
              />
              <Controller
                name="cityOfResidence"
                control={control}
                render={({ field }) => (
                  <SelectInput
                    {...field}
                    formLabel="City of Residence"
                    placeholder="Select city"
                    value={field.value || ""}
                    options={citiesOfResidence.map((city) => ({
                      label: city.name,
                      value: String(city.id),
                    }))}
                    onValueChange={field.onChange}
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
                <CustomInput
                  {...field}
                  label="Residential Address"
                  type="text"
                  placeholder="Enter residential street address"
                  wrapperClassName="mb-0"
                  errorMessage={errors.homeAddress?.message}
                />
              )}
            />
          </div>
        </SettingsSection>

        {/* Bank Account Details */}
        <SettingsSection
          title="Bank Account"
          description="Payout bank account details. Updating your phone number or bank details requires an email OTP."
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

export default LandlordProfileForm;
