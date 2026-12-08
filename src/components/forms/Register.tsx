"use client";

import React from "react";
import Divider from "@/components/misc/Divider";
import CustomInput from "@/components/inputs/CustomInput";
import Link from "next/link";
// Temporarily disabled VERIFY_EMAIL_ROUTE until email is set up
// import { SIGN_IN_ROUTE, VERIFY_EMAIL_ROUTE } from "@/constants/routes";
import { SIGN_IN_ROUTE } from "@/constants/routes";
import SelectInput from "@/components/inputs/SelectInput";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { RegisterFormSchema } from "@/store/schema/registerSchema";
import { z } from "zod";
import { extractServerErrorMessage, showToaster } from "@/lib/general";
import PasswordInput from "../inputs/PasswordInput";
import { useRouter } from "next/navigation";
import GoogleAuthButton from "../auth/GoogleAuth";
import { userRoles } from "@/store/data/user";
import CustomButton from "../buttons/CustomButton";
import { IUserRole } from "@/interface/user";
import { useMutation } from "@tanstack/react-query";
import { register } from "@/services/auth.service";
import { useUser } from "@/hooks/useUser";

const RegisterForm = () => {
  const { push } = useRouter();
  const { user } = useUser();

  const mutation = useMutation({
    mutationFn: register,
    onSuccess: (data) => {
      showToaster(
        data?.message ||
          // Temporarily disabled email verification until email is set up
          // "Your account has been registered successfully! Confirm your email to complete your registration",
          "Your account has been registered successfully! Please sign in.",
        "success"
      );

      // Temporarily disabled email verification step until email is set up
      // push(`${VERIFY_EMAIL_ROUTE}?email=${data?.data?.email}`);
      push(SIGN_IN_ROUTE);
    },
    onError: (error) => {
      console.log("error from component", error);
      showToaster(extractServerErrorMessage(error), "destructive");
    },
  });

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(RegisterFormSchema),
    defaultValues: {
      email: "",
      password: "",
      phoneNumber: "",
      role: "" as IUserRole,
      confirmPassword: "",
      fullName: "",
    },
  });

  const onSubmit: SubmitHandler<z.infer<typeof RegisterFormSchema>> = async (
    data
  ) => {
    try {
      mutation.mutateAsync(data);
    } catch (error) {
      throw error;
    }
  };

  return (
    <div className="p-6 sm:p-10 w-full max-w-[540px] mx-auto bg-white rounded-2xl border border-gray-200 shadow-sm">
      <div className="mb-7 text-center">
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">
          Create an account
        </h1>
        <p className="text-sm text-gray-500 mt-1.5">
          Join Property Sec to buy, rent, or list properties and products
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
            name="fullName"
            control={control}
            render={({ field }) => (
              <CustomInput
                {...field}
                label="Full name"
                type="text"
                name={field.name}
                placeholder="Enter your full name"
                errorMessage={errors.fullName?.message}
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
                label="Email address"
                name={field.name}
                type="email"
                placeholder="you@example.com"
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
                label="Phone number"
                name={field.name}
                type="tel"
                placeholder="Enter phone number"
                errorMessage={errors.phoneNumber?.message}
              />
            )}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Controller
            name="password"
            control={control}
            render={({ field }) => (
              <PasswordInput
                {...field}
                name={field.name}
                label="Password"
                placeholder="Create a password"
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
                name={field.name}
                label="Confirm Password"
                placeholder="Confirm password"
                errorMessage={errors.confirmPassword?.message}
              />
            )}
          />
        </div>

        <CustomButton
          className="w-full h-11 font-semibold mt-2"
          type="submit"
          loading={mutation.isPending || isSubmitting}
          loadingText="Creating account..."
        >
          Create Account
        </CustomButton>
      </form>

      {!user && (
        <>
          <Divider text="Or sign up with" />

          <GoogleAuthButton buttonText="Sign up with Google" />

          <p className="mt-6 text-center text-sm text-gray-600">
            Already have an account?{" "}
            <Link
              href={SIGN_IN_ROUTE}
              className="font-semibold text-primary hover:underline"
              prefetch
            >
              Sign in
            </Link>
          </p>
        </>
      )}
    </div>
  );
};

export default RegisterForm;
