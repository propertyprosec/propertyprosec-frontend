"use client";

import React from "react";
import Link from "next/link";
import Divider from "@/components/misc/Divider";
import CustomInput from "@/components/inputs/CustomInput";
import {
  FORGOT_PASSWORD_ROUTE,
  SIGN_UP_ROUTE,
  VERIFY_EMAIL_ROUTE,
} from "@/constants/routes";
import { formStyle } from "@/lib/authSharedStyles";
import PasswordInput from "@/components/inputs/PasswordInput";
import { useForm, Controller, SubmitHandler } from "react-hook-form";
import { z } from "zod";
import { LoginFormSchema } from "@/store/schema/auth";
import { zodResolver } from "@hookform/resolvers/zod";
import { extractServerErrorMessage, showToaster } from "@/lib/general";
import CustomButton from "../buttons/CustomButton";
import GoogleAuthButton from "../auth/GoogleAuth";
import { AccessToken } from "../../../interface/auth";
import { useAuth } from "@/hooks/useAuth";
import { useMutation } from "@tanstack/react-query";
import { loginApi } from "@/services/auth.service";
import { useRouter } from "next/navigation";

const LoginForm = () => {
  const { login } = useAuth();
  const { push } = useRouter();

  const mutation = useMutation({
    mutationFn: loginApi,
    onSuccess: async (data) => {
      await login((data as any)?.token as AccessToken);
    },
    onError: (error, variables) => {
      console.log("error", error);
      const errorMsg = extractServerErrorMessage(error);
      showToaster(
        errorMsg || "An error occurred on login",
        "destructive"
      );

      if (
        variables?.email &&
        errorMsg?.toLowerCase().includes("verify your email")
      ) {
        push(
          `${VERIFY_EMAIL_ROUTE}?email=${encodeURIComponent(variables.email.trim())}`
        );
      }
    },
  });

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(LoginFormSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit: SubmitHandler<z.infer<typeof LoginFormSchema>> = async (
    data
  ) => {
    try {
      mutation.mutateAsync(data);
    } catch (error) {
      throw error;
    }
  };

  return (
    <div className={formStyle}>
      <div className="mb-7 text-center">
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
          Welcome back
        </h1>
        <p className="text-sm text-gray-500 mt-1.5">
          Sign in to your Property Sec account to continue
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <Controller
          name="email"
          control={control}
          render={({ field }) => (
            <CustomInput
              {...field}
              label="Email address"
              name={field.name}
              type="email"
              placeholder="you@example.com"
              errorMessage={errors.email?.message}
            />
          )}
        />

        <div>
          <Controller
            name="password"
            control={control}
            render={({ field }) => (
              <PasswordInput
                {...field}
                name={field.name}
                label="Password"
                placeholder="Enter your password"
                errorMessage={errors.password?.message}
              />
            )}
          />

          <div className="mt-2 flex justify-end">
            <Link
              href={FORGOT_PASSWORD_ROUTE}
              className="text-xs font-semibold text-primary hover:underline"
              prefetch
            >
              Forgot password?
            </Link>
          </div>
        </div>

        <CustomButton
          type="submit"
          className="w-full h-11 font-semibold"
          loading={mutation.isPending}
          loadingText="Signing in..."
        >
          Sign In
        </CustomButton>
      </form>

      <Divider text="Or continue with" />

      <GoogleAuthButton buttonText="Continue with Google" />

      <p className="mt-6 text-center text-sm text-gray-600">
        Don&apos;t have an account yet?{" "}
        <Link
          href={SIGN_UP_ROUTE}
          className="font-semibold text-primary hover:underline"
        >
          Sign up
        </Link>
      </p>
    </div>
  );
};

export default LoginForm;
