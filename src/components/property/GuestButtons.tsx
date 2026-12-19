"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { IProperty } from "@/interface/property";
import CustomButton from "../buttons/CustomButton";
import { SIGN_IN_ROUTE } from "@/constants/routes";
import { getJourneyConfig } from "@/lib/propertyJourney";
import { Lock } from "lucide-react";

interface GuestButtonsProps {
  property: IProperty;
}

const GuestButtons: React.FC<GuestButtonsProps> = ({ property }) => {
  const router = useRouter();

  const journey = getJourneyConfig({
    itemType: "property",
    categoryName: property.category?.name,
    propertyType: property.type,
  });

  const isSold = property.availability === "sold";

  const handleRedirectToLogin = () => {
    router.push(SIGN_IN_ROUTE);
  };

  return (
    <div className="space-y-3">
      <CustomButton
        className="w-full"
        disabled={isSold}
        onClick={handleRedirectToLogin}
      >
        {isSold ? "Reserved in Prosec Escrow" : journey.primaryCtaLabel}
      </CustomButton>

      {journey.channel === "rent" && !isSold && (
        <CustomButton
          className="w-full"
          variant="outline"
          onClick={handleRedirectToLogin}
        >
          Apply for Prosec Rent Loan
        </CustomButton>
      )}

      <CustomButton
        className="w-full"
        variant="secondary"
        disabled={isSold}
        onClick={handleRedirectToLogin}
      >
        Book Inspection
      </CustomButton>

      <div className="rounded-md border border-gray-200 bg-gray-50 px-3.5 py-3 text-xs text-gray-600 space-y-1">
        <div className="flex items-center gap-1.5 font-medium text-gray-900">
          <Lock className="h-3.5 w-3.5 text-gray-500 shrink-0" />
          <span>Escrow protection</span>
        </div>
        <p className="leading-relaxed">
          Sign in to book an inspection or pay via Prosec Escrow.{" "}
          {journey.counterpartyLabel} contact and {journey.handoverNoun}{" "}
          details unlock in your Escrow Orders after payment. Do not pay
          landlords or sellers directly.
        </p>
      </div>
    </div>
  );
};

export default GuestButtons;
