import React from "react";
import PropertyPaymentForm from "@/components/forms/PropertyPaymentForm";
import { IUser } from "@/interface/user";
import { IProperty } from "@/interface/property";
import { computeClientEscrowSplit } from "@/interface/order";
import { formatPrice } from "@/lib/payment";
import { getJourneyConfig } from "@/lib/propertyJourney";
import { ShieldCheck } from "lucide-react";

interface Props {
  setShowModal: React.Dispatch<React.SetStateAction<boolean>>;
  user?: IUser;
  propertyId: string;
  property: IProperty;
}

const PropertyPaymentDetails = (props: Props) => {
  const { property } = props;
  const location = [property.street, property.address].filter(Boolean).join(", ");
  const split = computeClientEscrowSplit(Number(property.price || 0));
  const journey = getJourneyConfig({
    itemType: "property",
    categoryName: property.category?.name,
    propertyType: property.type,
  });

  return (
    <div>
      <div className="mb-5 rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium text-gray-900">{property.title}</p>
          <span className="rounded bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
            {journey.channelBadge}
          </span>
        </div>
        {location && <p className="mt-0.5 text-xs text-gray-500">{location}</p>}
        <div className="mt-3 space-y-1.5 border-t border-gray-200 pt-3 text-xs">
          <div className="flex items-center justify-between text-gray-600">
            <span>Listed Price</span>
            <span>{formatPrice(split.price, property.currency)}</span>
          </div>
          <div className="flex items-center justify-between text-gray-600">
            <span>VAT (7.5%)</span>
            <span>{formatPrice(split.vat, property.currency)}</span>
          </div>
          <div className="flex items-center justify-between border-t border-gray-200 pt-2">
            <span className="font-medium text-gray-700">
              Total Payable to Prosec Escrow
            </span>
            <span className="text-base font-semibold text-gray-900">
              {formatPrice(split.total, property.currency)}
            </span>
          </div>
        </div>
        <div className="mt-3 flex items-start gap-2 rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-[11px] text-sky-900">
          <ShieldCheck className="h-4 w-4 shrink-0 text-primary mt-0.5" />
          <span>
            100% of your payment stays in Prosec Escrow and is released to the{" "}
            {journey.counterpartyLabel.toLowerCase()} only after{" "}
            <strong>{journey.handoverNoun}</strong> is confirmed.
          </span>
        </div>
      </div>

      <div className="mb-6">
        <p className="mb-2 text-sm font-medium text-gray-900">
          What happens next
        </p>
        <ol className="space-y-2">
          {journey.paymentSteps.map((step, index) => (
            <li key={step} className="flex items-start gap-3 text-sm text-gray-600">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-gray-300 text-[11px] font-medium text-gray-600">
                {index + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </div>

      <PropertyPaymentForm {...props} />
    </div>
  );
};

export default PropertyPaymentDetails;
