"use client";

import React, { useState } from "react";
import { Control, Controller, FieldErrors } from "react-hook-form";
import CustomInput from "../inputs/CustomInput";
import CustomButton from "../buttons/CustomButton";
import TitleWithHR from "../misc/TitleWithHR";
import { requestChangeOtp } from "@/services/user.service";
import { extractServerErrorMessage, showToaster } from "@/lib/general";
import { IUser } from "@/interface/user";

interface BankAccountFieldsProps {
  control: Control<any>;
  errors: FieldErrors<any>;
  hideTitle?: boolean;
}

export const BankAccountFields: React.FC<BankAccountFieldsProps> = ({
  control,
  errors,
  hideTitle = false,
}) => {
  return (
    <div className="space-y-4">
      {!hideTitle && (
        <TitleWithHR title="Bank Account Details" className="mb-6" />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Controller
          name="bankName"
          control={control}
          render={({ field }) => (
            <CustomInput
              {...field}
              label="Bank Name"
              type="text"
              placeholder="Enter bank name"
              wrapperClassName="mb-0"
              errorMessage={errors.bankName?.message as string | undefined}
            />
          )}
        />
        <Controller
          name="bankAccountNumber"
          control={control}
          render={({ field }) => (
            <CustomInput
              {...field}
              label="Account Number"
              type="text"
              placeholder="Enter 10-digit account number"
              wrapperClassName="mb-0"
              errorMessage={
                errors.bankAccountNumber?.message as string | undefined
              }
            />
          )}
        />
      </div>

      <Controller
        name="bankAccountName"
        control={control}
        render={({ field }) => (
          <CustomInput
            {...field}
            label="Account Name"
            type="text"
            placeholder="Enter account holder name"
            wrapperClassName="mb-0"
            errorMessage={errors.bankAccountName?.message as string | undefined}
          />
        )}
      />
    </div>
  );
};

interface ChangeOtpPromptProps {
  user?: IUser | null;
  token?: string;
  control: Control<any>;
  errors: FieldErrors<any>;
  watchedPhone?: string;
  watchedBankName?: string;
  watchedBankAccountNumber?: string;
}

export const ChangeOtpPrompt: React.FC<ChangeOtpPromptProps> = ({
  user,
  token,
  control,
  errors,
  watchedPhone,
  watchedBankName,
  watchedBankAccountNumber,
}) => {
  const [sendingOtp, setSendingOtp] = useState(false);

  const isPhoneChanged =
    Boolean(user?.phoneNumber) &&
    Boolean(watchedPhone) &&
    watchedPhone !== user?.phoneNumber;

  const isBankChanged =
    Boolean(user?.bankAccountNumber) &&
    ((Boolean(watchedBankAccountNumber) &&
      watchedBankAccountNumber !== user?.bankAccountNumber) ||
      (Boolean(watchedBankName) && watchedBankName !== (user?.bankName || "")));

  if (!isPhoneChanged && !isBankChanged) {
    return null;
  }

  const handleSendOtp = async () => {
    if (!token) return;
    try {
      setSendingOtp(true);
      await requestChangeOtp(token);
      showToaster(
        "Verification OTP sent to your registered email.",
        "success"
      );
    } catch (error) {
      const msg =
        extractServerErrorMessage(error) || "Failed to send verification OTP.";
      showToaster(msg, "destructive");
    } finally {
      setSendingOtp(false);
    }
  };

  return (
    <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-3">
      <div>
        <p className="text-sm font-semibold text-amber-900">
          Security Verification Required (1-Year Lock Policy)
        </p>
        <p className="text-xs text-amber-800 mt-1">
          Phone number and bank account details can only be changed once every 1
          year and require an OTP sent to your registered email ({user?.email}).
          Email addresses cannot be changed.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end gap-3">
        <div className="flex-1">
          <Controller
            name="changeOtp"
            control={control}
            render={({ field }) => (
              <CustomInput
                {...field}
                label="Email Change OTP"
                type="text"
                placeholder="Enter OTP sent to your registered email"
                errorMessage={errors.changeOtp?.message as string | undefined}
              />
            )}
          />
        </div>
        <CustomButton
          type="button"
          variant="outline"
          onClick={handleSendOtp}
          loading={sendingOtp}
          disabled={sendingOtp || !token}
          className="w-auto whitespace-nowrap"
        >
          Send OTP to Registered Email
        </CustomButton>
      </div>
    </div>
  );
};
