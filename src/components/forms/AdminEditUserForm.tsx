"use client";

import React, { useMemo } from "react";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import { useMutation, useQuery } from "@tanstack/react-query";

import { adminUpdateUser } from "@/services/user.service";
import { fetchCountries } from "@/services/location.service";
import { extractServerErrorMessage, showToaster } from "@/lib/general";
import { sortCountriesWithPriority } from "@/lib/location";
import type { IUser } from "@/interface/user";
import type { ICountry } from "@/interface/location";
import { revalidateCacheTags } from "@/actions/cache";

import CustomInput from "../inputs/CustomInput";
import SelectInput, { ISelectOption } from "../inputs/SelectInput";
import CustomButton from "../buttons/CustomButton";
import TitleWithHR from "../misc/TitleWithHR";

type FormData = {
  fullName: string;
  phoneNumber?: string;
  nin?: string;
  bvn?: string;
  stateOfResidence?: string;
  nationality?: string;
  bankAccountNumber?: string;
  bankAccountName?: string;
  businessName?: string;
  businessRegNo?: string;
  businessAddress?: string;
  cityOfResidence?: string;
  homeAddress?: string;
  stateOfOrigin?: string;
  nextOfKin?: string;
  religion?: string;
  monthlySalary?: number;
  bankName?: string;
};

interface Props {
  user: IUser;
  token: string;
  countries?: ICountry[];
  onSuccess: () => void;
  onCancel: () => void;
}

const AdminEditUserForm: React.FC<Props> = ({
  user,
  token,
  countries = [],
  onSuccess,
  onCancel,
}) => {
  const { data: fetchedCountries } = useQuery({
    queryKey: ["countries"],
    queryFn: async () => {
      const res = await fetchCountries();
      return res?.data || [];
    },
    initialData: countries.length > 0 ? countries : undefined,
    enabled: countries.length === 0,
    staleTime: 1000 * 60 * 60,
  });

  const availableCountries = useMemo(
    () => (countries.length > 0 ? countries : fetchedCountries || []),
    [countries, fetchedCountries]
  );

  const resolvedNationality = useMemo(() => {
    const raw = user.nationality || "";
    if (!raw) return "";
    const matched = availableCountries.find(
      (c) => String(c.id) === raw || c.name.toLowerCase() === raw.toLowerCase()
    );
    return matched ? matched.name : raw;
  }, [user.nationality, availableCountries]);

  const resolvedStateOfResidence = useMemo(() => {
    const raw = user.stateOfResidence || "";
    if (!raw) return "";
    for (const country of availableCountries) {
      const matched = country.states?.find(
        (s) => String(s.id) === raw || s.name.toLowerCase() === raw.toLowerCase()
      );
      if (matched) return matched.name;
    }
    return raw;
  }, [user.stateOfResidence, availableCountries]);

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    defaultValues: {
      fullName: user.fullName || "",
      phoneNumber: user.phoneNumber || "",
      nin: user.nin || "",
      bvn: user.bvn || "",
      stateOfResidence: resolvedStateOfResidence,
      nationality: resolvedNationality,
      bankAccountNumber: user.bankAccountNumber || "",
      bankAccountName: user.bankAccountName || "",
      businessName: user.businessName || "",
      businessRegNo: user.businessRegNo || "",
      businessAddress: user.businessAddress || "",
      cityOfResidence: user.cityOfResidence || "",
      homeAddress: user.homeAddress || "",
      stateOfOrigin: user.stateOfOrigin || "",
      nextOfKin: user.nextOfKinName || "",
      religion: user.religion || "",
      monthlySalary: user.monthlySalary || undefined,
      bankName: user.bankName || "",
    },
  });

  const selectedNationality = watch("nationality");

  const countryOptions: ISelectOption[] = useMemo(() => {
    const opts = sortCountriesWithPriority(availableCountries).map(
      (country) => ({
        label: country.name,
        value: country.name,
      })
    );
    if (
      resolvedNationality &&
      !opts.some((opt) => opt.value === resolvedNationality)
    ) {
      opts.unshift({ label: resolvedNationality, value: resolvedNationality });
    }
    return opts;
  }, [availableCountries, resolvedNationality]);

  const stateOptions: ISelectOption[] = useMemo(() => {
    const matchedCountry = availableCountries.find(
      (c) =>
        c.name.toLowerCase() === (selectedNationality || "").toLowerCase() ||
        String(c.id) === selectedNationality
    );
    const nigeria = availableCountries.find((c) =>
      c.name.toLowerCase().includes("nigeria")
    );
    const states =
      matchedCountry?.states && matchedCountry.states.length > 0
        ? matchedCountry.states
        : nigeria?.states || [];

    const opts = states
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((state) => ({
        label: state.name,
        value: state.name,
      }));
    if (
      resolvedStateOfResidence &&
      !opts.some((opt) => opt.value === resolvedStateOfResidence)
    ) {
      opts.unshift({
        label: resolvedStateOfResidence,
        value: resolvedStateOfResidence,
      });
    }
    return opts;
  }, [availableCountries, selectedNationality, resolvedStateOfResidence]);

  const mutation = useMutation({
    mutationFn: adminUpdateUser,
    onSuccess: (data) => {
      if (data?.success) {
        revalidateCacheTags([
          "admin-users",
          "admin-subscribed-users",
          "fetchUserById",
        ]).catch((error) => {
          console.error("Failed to revalidate admin user tags:", error);
        });
        showToaster("User updated successfully", "success");
        onSuccess();
      } else {
        showToaster("Failed to update user", "destructive");
      }
    },
    onError: (error: any) => {
      const errorMessage = extractServerErrorMessage(error);
      showToaster(errorMessage || "Failed to update user", "destructive");
    },
  });

  const onSubmit: SubmitHandler<FormData> = async (data) => {
    const formData = new FormData();
    
    // Add all non-empty fields to formData
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        formData.append(key, value.toString());
      }
    });

    mutation.mutate({
      userId: user.id,
      token,
      formData,
    });
  };

  return (
    <div className="p-6 max-h-[80vh] overflow-y-auto">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <TitleWithHR title="Basic Information" className="mb-4" />
        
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
              wrapperClassName="mb-4"
              errorMessage={errors.fullName?.message}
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
              type="text"
              placeholder="Enter phone number"
              wrapperClassName="mb-4"
              errorMessage={errors.phoneNumber?.message}
            />
          )}
        />

        <TitleWithHR title="Personal Information" className="mb-4" />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Controller
            name="nin"
            control={control}
            render={({ field }) => (
              <CustomInput
                {...field}
                label="NIN"
                type="text"
                placeholder="Enter NIN"
                wrapperClassName="mb-4"
                errorMessage={errors.nin?.message}
              />
            )}
          />

          <Controller
            name="bvn"
            control={control}
            render={({ field }) => (
              <CustomInput
                {...field}
                label="BVN"
                type="text"
                placeholder="Enter BVN"
                wrapperClassName="mb-4"
                errorMessage={errors.bvn?.message}
              />
            )}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Controller
            name="stateOfResidence"
            control={control}
            render={({ field }) => (
              <SelectInput
                {...field}
                formLabel="State of Residence"
                placeholder="Select state"
                value={field.value || ""}
                options={stateOptions}
                onValueChange={field.onChange}
                wrapperClassName="mb-4"
                emptyMessage="No states available"
                errorMessage={errors.stateOfResidence?.message}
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
                placeholder="Select nationality"
                value={field.value || ""}
                options={countryOptions}
                onValueChange={field.onChange}
                wrapperClassName="mb-4"
                emptyMessage="No countries available"
                errorMessage={errors.nationality?.message}
              />
            )}
          />
        </div>

        <TitleWithHR title="Banking Information" className="mb-4" />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Controller
            name="bankAccountNumber"
            control={control}
            render={({ field }) => (
              <CustomInput
                {...field}
                label="Bank Account Number"
                type="text"
                placeholder="Enter account number"
                wrapperClassName="mb-4"
                errorMessage={errors.bankAccountNumber?.message}
              />
            )}
          />

          <Controller
            name="bankAccountName"
            control={control}
            render={({ field }) => (
              <CustomInput
                {...field}
                label="Bank Account Name"
                type="text"
                placeholder="Enter account name"
                wrapperClassName="mb-4"
                errorMessage={errors.bankAccountName?.message}
              />
            )}
          />
        </div>

        <div className="flex justify-end gap-3 pt-6">
          <CustomButton
            type="button"
            variant="tertiary"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Cancel
          </CustomButton>
          <CustomButton
            type="submit"
            loading={isSubmitting}
          >
            Update User
          </CustomButton>
        </div>
      </form>
    </div>
  );
};

export default AdminEditUserForm;