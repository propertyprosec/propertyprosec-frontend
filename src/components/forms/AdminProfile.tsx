"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";

import { useUser } from "@/hooks/useUser";
import { revalidateCurrentUser } from "@/actions/user";
import { updateUserProfile } from "@/services/user.service";
import { extractServerErrorMessage, showToaster } from "@/lib/general";
import { appendFiles } from "@/lib/files";
import type { IUser } from "@/interface/user";

import CustomInput from "../inputs/CustomInput";
import PasswordInput from "../inputs/PasswordInput";
import CustomButton from "../buttons/CustomButton";
import {
  AccountSettingsHeader,
  ProfilePhotoField,
  SettingsSection,
} from "./AccountSettingsLayout";

type FormData = {
  fullName: string;
  email: string;
  phoneNumber?: string;
  oldPassword?: string;
  password?: string;
  confirmPassword?: string;
};

interface Props {
  token: string;
}

const AdminProfileForm: React.FC<Props> = ({ token }) => {
  const { user, updateUser } = useUser();
  const [passportFile, setPassportFile] = useState<File[]>();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
  } = useForm<FormData>({
    defaultValues: {
      fullName: "",
      email: "",
      phoneNumber: "",
      oldPassword: "",
      password: "",
      confirmPassword: "",
    },
  });

  const mutation = useMutation({
    mutationFn: updateUserProfile,
    onSuccess: (data) => {
      if (!data?.data) return;
      const userInfo = {
        ...user,
        ...data?.data,
      } as IUser;
      setPassportFile(undefined);
      setValue("oldPassword", "");
      setValue("password", "");
      setValue("confirmPassword", "");
      updateUser(userInfo, token);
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
  }, [user, setValue]);

  const existingProfileImageUrl = useMemo(
    () =>
      user?.profileFiles?.find((file) => file.fileCategory === "profile_image")
        ?.fileUrl,
    [user?.profileFiles]
  );

  const onSubmit: SubmitHandler<FormData> = async (payload) => {
    if (!user) return;

    if (payload.password && payload.password !== payload.confirmPassword) {
      showToaster("Passwords do not match", "destructive");
      return;
    }

    const formData = new FormData();
    Object.entries(payload).forEach(([key, value]) => {
      if (!value || key === "email") return;
      if (key === "phoneNumber" && value === (user.phoneNumber || "")) return;
      formData.append(key, value as string);
    });

    if (passportFile && passportFile.length > 0) {
      appendFiles(formData, passportFile, "profileImage");
    }

    try {
      await mutation.mutateAsync({ token, formData });
    } catch {
      // handled in mutation
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      <AccountSettingsHeader
        description="Update your administrator profile details and account password."
        userId={user?.id}
      />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <SettingsSection
          title="Personal Information"
          description="Your administrator name, contact details, and profile photo."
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
              rules={{ required: "Full name is required" }}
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
                  />
                )}
              />
            </div>
          </div>
        </SettingsSection>

        <div className="flex justify-end pt-5 border-t border-gray-200">
          <CustomButton
            as="button"
            type="submit"
            variant="primary"
            loading={isSubmitting || mutation.isPending}
            disabled={isSubmitting || mutation.isPending}
          >
            Save changes
          </CustomButton>
        </div>
      </form>
    </div>
  );
};

export default AdminProfileForm;
