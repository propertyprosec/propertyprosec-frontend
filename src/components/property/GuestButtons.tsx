"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { IProperty } from "@/interface/property";
import CustomButton from "../buttons/CustomButton";
import { SIGN_IN_ROUTE } from "@/constants/routes";
import { getJourneyConfig } from "@/lib/propertyJourney";
import { Lock, ShieldCheck } from "lucide-react";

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

      <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 text-xs text-gray-700 space-y-1.5">
        <div className="flex items-center gap-1.5 font-semibold text-gray-900">
          <Lock className="h-3.5 w-3.5 text-primary shrink-0" />
          <span>Escrow-Gated Owner Contact</span>
        </div>
        <p className="leading-relaxed text-gray-600">
          Sign in to book an inspection or pay into Prosec Escrow. Direct{" "}
          {journey.counterpartyLabel.toLowerCase()} contact and{" "}
          <span className="font-medium text-gray-800">
            {journey.handoverNoun}
          </span>{" "}
          coordination unlock inside your Escrow Orders after payment.
        </p>
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-primary pt-0.5">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          <span>Never pay landlords or sellers directly</span>
        </div>
      </div>
    </div>
  );
};

export default GuestButtons;
