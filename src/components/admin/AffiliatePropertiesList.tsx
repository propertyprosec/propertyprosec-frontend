"use client";

import React from "react";
import { IProperty } from "@/interface/property";
import { IUser } from "@/interface/user";
import { IMeta } from "@/interface/general";
import PropertyCard from "@/components/property/PropertyCard";
import { Stat, StatsWrapper } from "@/components/misc/Stat";
import TabbedListingView from "@/components/misc/TabbedListingView";

interface Props {
  initialProperties: IProperty[];
  affiliate: IUser;
  meta?: IMeta;
}

const AffiliatePropertiesList = (props: Props) => {
  const { initialProperties, affiliate, meta } = props;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
          Properties in {affiliate.fullName}&apos;s Shop
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Affiliate: {affiliate.fullName} ({affiliate.email})
        </p>
      </div>

      <StatsWrapper>
        <Stat
          title="Total Properties"
          value={String(meta?.total || initialProperties.length)}
          subtitle="Active in affiliate shop"
        />
        <Stat
          title="Current Page"
          value={`${meta?.currentPage || 1} of ${meta?.lastPage || 1}`}
          subtitle="Pagination status"
        />
      </StatsWrapper>

      <TabbedListingView
        items={initialProperties}
        title=""
        tabs={["all"]}
        tabDescription=""
        emptyStateMessage="This affiliate has no properties in their shop yet."
        renderItem={(property: IProperty, index: number) => (
          <PropertyCard key={property.id || index} property={property} />
        )}
      />
    </div>
  );
};

export default AffiliatePropertiesList;