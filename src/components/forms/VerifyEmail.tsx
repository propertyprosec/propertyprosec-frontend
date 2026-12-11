"use client";

import React, { useState } from "react";
import { formStyle } from "@/lib/authSharedStyles";
import OTPInput from "../inputs/OTPInput";
import { showToaster, extractServerErrorMessage } from "@/lib/general";
import { useRouter } from "next/navigation";
import { SIGN_IN_ROUTE } from "@/constants/routes";
import CustomButton from "../buttons/CustomButton";
import { useMutation } from "@tanstack/react-query";
import { verifyOtpApi } from "@/services/auth.service";
import ResendOtp from "../auth/ResendOtp";

interface Props {
  email: string;
}

const VerifyEmail = (props: Props) => {
  const [otp, setOtp] = useState("");
  const { push } = useRouter();

  const mutation = useMutation({
    mutationFn: verifyOtpApi,
    onSuccess: () => {
      showToaster("Your email has been verified successfully!", "success");
      push(SIGN_IN_ROUTE);
    },
    onError: (error) => {
      showToaster(extractServerErrorMessage(error), "destructive");
      console.error(error);
    },
  });

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!otp || otp.length < 6) return;
    mutation.mutate({ email: props.email, otp });
  };

  return (
    <form onSubmit={onSubmit} className={formStyle}>
      <div className="mb-7 text-center">
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
          Verify your email
        </h1>
        <p className="text-sm text-gray-500 mt-1.5 leading-relaxed">
          We sent a 6-digit verification code to{" "}
          <span className="font-semibold text-gray-800">{props.email}</span>.
          This code expires within 20 minutes.
        </p>
      </div>

      <div className="mb-7 flex justify-center">
        <OTPInput otp={otp} setOtp={setOtp} />
      </div>

      <CustomButton
        className="w-full h-11 font-semibold mb-5"
        disabled={!otp || otp.length < 6}
        loading={mutation.isPending}
        loadingText="Verifying..."
      >
        Verify Email
      </CustomButton>

      <ResendOtp email={props.email} otp={otp} setOtp={setOtp} />
    </form>
  );
};

export default VerifyEmail;
