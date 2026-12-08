"use client";

import React from "react";
import InspectionForm from "../forms/InspectionForm";
import { IUser } from "@/interface/user";
import { IProperty, parsePropertyMeta } from "@/interface/property";
import { usePublicConfig } from "@/hooks/usePublicConfig";
import { formatPrice } from "@/lib/payment";

interface Props {
  setShowModal: React.Dispatch<React.SetStateAction<boolean>>;
  user?: IUser;
  propertyId: string;
  property?: IProperty;
}

const STEPS = [
  "You will be taken to Paystack to pay the inspection fee securely.",
  "After payment, your inspection request is sent to our team.",
  "We will contact you using the phone number and email you provide.",
];

const InspectionDetails = ({ property, ...props }: Props) => {
  const { config } = usePublicConfig();

  const propMeta = parsePropertyMeta(property?.meta);
  const categoryOverride =
    property?.categoryId &&
    config.inspection.categoryOverrides?.[property.categoryId];

  const effectiveInspectionFee =
    (property?.inspectionFee && property.inspectionFee > 0
      ? property.inspectionFee
      : undefined) ??
    (propMeta.inspectionFee && Number(propMeta.inspectionFee) > 0
      ? Number(propMeta.inspectionFee)
      : undefined) ??
    (property?.category?.inspectionFee && property.category.inspectionFee > 0
      ? property.category.inspectionFee
      : undefined) ??
    (categoryOverride && Number(categoryOverride) > 0
      ? Number(categoryOverride)
      : undefined) ??
    config.inspection.defaultFeeNgn ??
    5000;

  return (
    <div>
      {property && (
        <div className="mb-5 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
          <p className="text-sm font-medium text-gray-900">{property.title}</p>
          {property.address && (
            <p className="mt-0.5 text-xs text-gray-500">{property.address}</p>
          )}
        </div>
      )}

      <div className="mb-5 flex items-center justify-between rounded-lg border border-gray-200 px-4 py-3">
        <div>
          <p className="text-sm font-medium text-gray-900">Inspection fee</p>
          <p className="text-xs text-gray-500">One-time and non-refundable</p>
        </div>
        <p className="text-base font-semibold text-gray-900">
          {formatPrice(effectiveInspectionFee)}
        </p>
      </div>

      <div className="mb-6">
        <p className="mb-2 text-sm font-medium text-gray-900">
          What happens next
        </p>
        <ol className="space-y-2">
          {STEPS.map((step, index) => (
            <li
              key={step}
              className="flex items-start gap-3 text-sm text-gray-600"
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-gray-300 text-[11px] font-medium text-gray-600">
                {index + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </div>

      <InspectionForm {...props} inspectionFee={effectiveInspectionFee} />
    </div>
  );
};

export default InspectionDetails;
