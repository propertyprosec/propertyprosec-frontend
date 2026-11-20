"use client";

import React from "react";
import Link from "next/link";
import CustomInput from "@/components/inputs/CustomInput";
import { formStyle } from "@/lib/authSharedStyles";
import CustomButton from "../buttons/CustomButton";
import { extractServerErrorMessage, showToaster } from "@/lib/general";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import { EmailSchema } from "@/store/schema/emailSchema";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { forgotPasswordApi } from "@/services/auth.service";
import { SIGN_IN_ROUTE } from "@/constants/routes";
import { ArrowLeft } from "lucide-react";

const ForgotPasswordForm = () => {
  const {
    formState: { errors, isValid, isSubmitting },
    handleSubmit,
    reset,
    control,
  } = useForm({
    resolver: zodResolver(EmailSchema),
    defaultValues: {
      email: "",
    },
  });

  const mutation = useMutation({
    mutationFn: forgotPasswordApi,
    onSuccess: async () => {
      reset();
      showToaster(
        "A password reset link has been sent to your email. Please check your inbox and follow the instructions provided to reset your password.",
        "success"
      );
    },
    onError: (error) => {
      showToaster(extractServerErrorMessage(error), "destructive");
    },
  });

  const onSubmit: SubmitHandler<z.infer<typeof EmailSchema>> = async (data) => {
    try {
      const formData = new FormData();
      formData.append("email", data.email);
      await mutation.mutateAsync({ formData });
    } catch (error) {
      console.log(error);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={formStyle}>
      <div className="mb-7 text-center">
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
          Forgot password?
        </h1>
        <p className="text-sm text-gray-500 mt-1.5">
          Enter your registered email address and we&apos;ll send you a password reset link.
        </p>
      </div>

      <Controller
        name="email"
        control={control}
        render={({ field }) => (
          <CustomInput
            {...field}
            label="Email address"
            placeholder="you@example.com"
            type="email"
            name={field.name}
            errorMessage={errors.email?.message}
            wrapperClassName="mb-6"
          />
        )}
      />

      <CustomButton
        disabled={!isValid}
        loading={mutation.isPending || isSubmitting}
        loadingText="Sending reset link..."
        className="w-full h-11 font-semibold mb-5"
      >
        Send Reset Link
      </CustomButton>

      <div className="text-center">
        <Link
          href={SIGN_IN_ROUTE}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Sign In</span>
        </Link>
      </div>
    </form>
  );
};

export default ForgotPasswordForm;
