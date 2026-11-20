"use client";

import React, { useState } from "react";
import ProductCard from "../property/PropertyCard";
import { IProperty } from "@/interface/property";
import TabbedListingView from "../misc/TabbedListingView";
import { IMeta } from "@/interface/general";
import CustomButton from "../buttons/CustomButton";
import { PROPERTIES_ROUTE, UPLOAD_PROPERTY_ROUTE } from "@/constants/routes";
import { ArrowUpRight, ChevronDown, ChevronUp, Plus, ShieldCheck } from "lucide-react";
import EscrowOrdersManager from "../orders/EscrowOrdersManager";

interface Props {
  properties: IProperty[];
  meta?: IMeta;
}
const Landlord = ({ properties, meta }: Props) => {
  const [showOrders, setShowOrders] = useState(false);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-xs">
        <button
          type="button"
          onClick={() => setShowOrders((prev) => !prev)}
          className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-gray-50 transition-colors"
        >
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-primary" />
            <div>
              <p className="text-sm font-semibold text-gray-900">
                Vendor Escrow Orders & Buyer Delivery Details
              </p>
              <p className="text-xs text-gray-500">
                View paid escrow orders, buyer contact info, and mark deliveries complete.
              </p>
            </div>
          </div>
          {showOrders ? (
            <ChevronUp className="w-4 h-4 text-gray-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-gray-500" />
          )}
        </button>
        {showOrders && (
          <div className="border-t border-gray-100 p-5 bg-gray-50/40">
            <EscrowOrdersManager mode="vendor" />
          </div>
        )}
      </div>

      <TabbedListingView
      items={properties}
      title="My Properties"
      subtitle="Manage your property portfolio, availability, and approval status."
      headerActions={
        <>
          <CustomButton
            as="link"
            href={PROPERTIES_ROUTE}
            variant="outline"
            linkClassName="w-auto inline-flex items-center gap-1.5 px-4 py-2 text-sm"
          >
            <span>Browse Properties</span>
            <ArrowUpRight className="w-4 h-4" />
          </CustomButton>
          <CustomButton
            as="link"
            href={UPLOAD_PROPERTY_ROUTE}
            variant="primary"
            linkClassName="w-auto inline-flex items-center gap-1.5 px-4 py-2 text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>New Property</span>
          </CustomButton>
        </>
      }
      tabs={["all", "draft", "published", "closed", "rejected", "sold"]}
      tabDescription="Filter your property listings by moderation, archived, or sales status. Renewing an expired subscription restores archived listings."
      emptyStateTitle="No properties in this view"
      emptyStateMessage="You don't have any property listings matching this status yet. Create a new listing to showcase your property to verified buyers and tenants."
      emptyStateAction={
        <CustomButton
          as="link"
          href={UPLOAD_PROPERTY_ROUTE}
          variant="primary"
          linkClassName="w-auto inline-flex items-center gap-1.5 px-5 py-2.5 text-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Post Your First Property</span>
        </CustomButton>
      }
      renderItem={(property: IProperty, index: number) => (
        <ProductCard key={property.id || index} property={property} />
      )}
      meta={meta}
      />
    </div>
  );
};

export default Landlord;
