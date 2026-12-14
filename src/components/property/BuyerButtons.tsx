"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { IProperty } from "@/interface/property";
import { IUser } from "@/interface/user";
import CustomButton from "../buttons/CustomButton";
import CustomModal from "../modal/CustomModal";
import InspectionDetails from "./InspectionDetails";
import PropertyPaymentDetails from "./PropertyPaymentDetails";
import { getJourneyConfig } from "@/lib/propertyJourney";
import {
  DASHBOARD_TAKE_LOAN_ROUTE,
  ORDERS_ROUTE,
} from "@/constants/routes";
import { CheckCircle2, Clock, Lock, ShieldCheck } from "lucide-react";

interface BuyerButtonsProps {
  user?: IUser;
  property: IProperty;
}

const BuyerButtons: React.FC<BuyerButtonsProps> = ({ user, property }) => {
  const router = useRouter();
  const [showInspectionModal, setShowInspectionModal] = useState(false);
  const [showPropertyModal, setShowPropertyModal] = useState(false);

  const journey = getJourneyConfig({
    itemType: "property",
    categoryName: property.category?.name,
    propertyType: property.type,
  });

  const inspections = property?.inspections || [];
  const userHasInspection = inspections.length > 0;
  const inspectionCompleted = inspections.some(
    (item) =>
      item.inspectionStatus === "COMPLETED" ||
      (item as { approvalStatus?: string }).approvalStatus === "approved"
  );
  const isSold = property.availability === "sold";
  const pendingApproval = user?.role === "buyer" && user.buyerApproved === false;

  return (
    <div className="space-y-3">
      {pendingApproval && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-800">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>
            Your buyer account is pending approval. You can browse and book
            inspections now, and pay into escrow once an admin approves it.
          </span>
        </div>
      )}

      <CustomButton
        className="w-full"
        disabled={isSold || pendingApproval}
        onClick={() => setShowPropertyModal(true)}
      >
        {isSold ? "Reserved in Prosec Escrow" : journey.primaryCtaLabel}
      </CustomButton>

      {journey.channel === "rent" && !isSold && (
        <CustomButton
          className="w-full"
          variant="outline"
          onClick={() => router.push(DASHBOARD_TAKE_LOAN_ROUTE)}
        >
          Apply for Prosec Rent Loan
        </CustomButton>
      )}

      {/* Inspection Button / Status */}
      {userHasInspection ? (
        <div
          className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
            inspectionCompleted
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-amber-200 bg-amber-50 text-amber-800"
          }`}
        >
          {inspectionCompleted ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          ) : (
            <Clock className="h-4 w-4 shrink-0 text-amber-600" />
          )}
          <span>
            {inspectionCompleted
              ? "Inspection Completed — Ready for Escrow Payment"
              : "Inspection Paid — Awaiting Physical Viewing"}
          </span>
        </div>
      ) : (
        <CustomButton
          className="w-full"
          variant="secondary"
          disabled={isSold}
          onClick={() => setShowInspectionModal(true)}
        >
          Proceed for Inspection
        </CustomButton>
      )}

      {/* Pre-Escrow Contact Protection Notice */}
      <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 text-xs text-gray-700 space-y-1.5">
        <div className="flex items-center gap-1.5 font-semibold text-gray-900">
          <Lock className="h-3.5 w-3.5 text-primary shrink-0" />
          <span>Escrow-Gated Owner Contact</span>
        </div>
        <p className="leading-relaxed text-gray-600">
          All capital is held safely by Prosec — never pay landlords or sellers
          directly. Direct contact and{" "}
          <span className="font-medium text-gray-800">
            {journey.handoverNoun}
          </span>{" "}
          coordination unlock in{" "}
          <Link
            href={ORDERS_ROUTE}
            className="font-semibold text-primary underline hover:no-underline"
          >
            My Escrow Orders
          </Link>{" "}
          once payment is in escrow.
        </p>
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-primary pt-0.5">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          <span>100% Capital Protected Until Handover Confirmation</span>
        </div>
      </div>

      <CustomModal
        title="Property Inspection"
        isShown={showInspectionModal}
        setIsShown={setShowInspectionModal}
      >
        <InspectionDetails
          propertyId={property.id}
          property={property}
          user={user}
          setShowModal={setShowInspectionModal}
        />
      </CustomModal>

      {/* Property Purchase Modal */}
      <CustomModal
        title={journey.modalTitle}
        isShown={showPropertyModal}
        setIsShown={setShowPropertyModal}
      >
        <PropertyPaymentDetails
          propertyId={property.id}
          user={user}
          property={property}
          setShowModal={setShowPropertyModal}
        />
      </CustomModal>
    </div>
  );
};

export default BuyerButtons;
