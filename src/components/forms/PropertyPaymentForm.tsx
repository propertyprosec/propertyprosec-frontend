"use client";

import { InspectionDetailsSchema } from "@/store/schema/inspectionDetailsSchema";
import { zodResolver } from "@hookform/resolvers/zod";
import React from "react";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import { z } from "zod";
import CustomInput from "../inputs/CustomInput";
import CustomButton from "../buttons/CustomButton";
import TitleWithHR from "../misc/TitleWithHR";
import { IUser } from "@/interface/user";
import { IProperty } from "@/interface/property";
import { extractServerErrorMessage, showToaster } from "@/lib/general";
import { useUser } from "@/hooks/useUser";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { initializeTransactionApi } from "@/services/payment.service";
import { getPaymentCallbackUrl } from "@/constants/env";
import { computeClientEscrowSplit } from "@/interface/order";
import { formatPrice } from "@/lib/payment";
import { getStoredAffiliateId } from "@/lib/affiliateTracker";
import { getJourneyConfig } from "@/lib/propertyJourney";

type PropertyPaymentFormData = z.infer<typeof InspectionDetailsSchema>;

interface Props {
  setShowModal: React.Dispatch<React.SetStateAction<boolean>>;
  user?: IUser;
  propertyId: string;
  property: IProperty;
}

const PropertyPaymentForm = ({
  setShowModal,
  user,
  propertyId,
  property,
}: Props) => {
  const affiliateId = getStoredAffiliateId(user?.id);
  const { token } = useUser();
  const router = useRouter();
  const [agreed, setAgreed] = React.useState(false);
  const split = computeClientEscrowSplit(Number(property.price || 0));
  const journey = getJourneyConfig({
    itemType: "property",
    categoryName: property.category?.name,
    propertyType: property.type,
  });

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(InspectionDetailsSchema),
    defaultValues: {
      fullName: user?.fullName || "",
      phoneNumber: user?.phoneNumber || "",
      email: user?.email || "",
    },
  });

  const initializeMutation = useMutation({
    mutationFn: async (data: PropertyPaymentFormData) => {
      return await initializeTransactionApi(token, {
        type: "property_purchase",
        amount: split.total,
        callbackUrl: getPaymentCallbackUrl("property_purchase"),
        metadata: {
          propertyId,
          propertyTitle: property.title,
          currency: property.currency,
          fullName: data.fullName,
          email: data.email,
          phoneNumber: data.phoneNumber,
          ...(affiliateId && { affiliateId }),
          userId: user?.id,
        },
      });
    },
    onSuccess: (response) => {
      if (response?.data && response.data.authorization_url) {
        router.replace(response.data.authorization_url);
      } else {
        showToaster("Failed to initialize payment", "destructive");
      }
    },
    onError: (error) => {
      console.error("Payment initialization error:", error);
      const message = extractServerErrorMessage(error);
      showToaster(
        message && message !== "Something went wrong. Please try again."
          ? message
          : "Failed to initialize payment. Please try again.",
        "destructive"
      );
    },
  });

  const onSubmit: SubmitHandler<
    z.infer<typeof InspectionDetailsSchema>
  > = async (payload) => {
    try {
      // Validate property availability before payment
      if (property.availability === "sold") {
        showToaster(
          "This property is no longer available for purchase",
          "destructive"
        );
        return;
      }

      if (user?.role === "buyer" && user.buyerApproved === false) {
        showToaster(
          "Your buyer account is pending approval. You can pay once it has been approved.",
          "destructive"
        );
        return;
      }

      initializeMutation.mutate(payload);
    } catch (error) {
      console.error("Payment initialization error:", error);
      showToaster(
        "Failed to initialize payment. Please try again.",
        "destructive"
      );
    }
  };

  return (
    <div>
      <form onSubmit={handleSubmit(onSubmit)}>
        <TitleWithHR
          title={journey.buyerSectionTitle}
          className="mb-6 text-left"
        />
        <Controller
          name="fullName"
          control={control}
          render={({ field }) => (
            <CustomInput
              {...field}
              label="Full Name"
              name={field.name}
              type="text"
              placeholder="Enter your full name"
              wrapperClassName="mb-6"
              errorMessage={errors.fullName?.message}
            />
          )}
        />
        <article className="md:flex gap-6">
          <Controller
            name="email"
            control={control}
            render={({ field }) => (
              <CustomInput
                {...field}
                label="Email Address"
                name={field.name}
                type="text"
                placeholder="Enter your email address"
                wrapperClassName="mb-6 md:w-1/2"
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
                type="text"
                placeholder="Enter your phone number"
                wrapperClassName="mb-6 md:w-1/2"
                errorMessage={errors.phoneNumber?.message}
              />
            )}
          />
        </article>
        <label className="mb-6 flex cursor-pointer items-start gap-3 text-sm text-gray-600">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 rounded border-gray-300 accent-primary"
          />
          <span>
            I have reviewed this property and I understand that I am paying{" "}
            {formatPrice(split.total, property.currency)} (including 7.5% VAT)
            into Prosec escrow, to be released only after{" "}
            {journey.handoverNoun.toLowerCase()} is confirmed.
          </span>
        </label>
        <div className="flex justify-end gap-4">
          <CustomButton
            variant="secondary"
            type="button"
            onClick={() => setShowModal(false)}
          >
            Cancel
          </CustomButton>
          <CustomButton
            type="submit"
            disabled={!agreed || isSubmitting || initializeMutation.isPending}
          >
            {initializeMutation.isPending
              ? "Processing..."
              : journey.submitButtonLabel}
          </CustomButton>
        </div>
      </form>
    </div>
  );
};

export default PropertyPaymentForm;
