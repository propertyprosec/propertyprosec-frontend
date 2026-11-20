"use client";

import React, { useState } from "react";
import { IUser } from "@/interface/user";
import { IMeta } from "@/interface/general";
import { Stat, StatsWrapper } from "@/components/misc/Stat";
import TabbedListingView from "@/components/misc/TabbedListingView";
import PropertyCard from "@/components/property/PropertyCard";

interface Props {
  buyerId: string;
  initialInspectedProperties: any[];
  initialPurchasedProperties: any[];
  buyer: IUser;
  inspectedMeta?: IMeta;
  purchasedMeta?: IMeta;
  activeTab: string;
}

const BuyerPropertiesList = (props: Props) => {
  const {
    buyerId,
    initialInspectedProperties,
    initialPurchasedProperties,
    buyer,
    inspectedMeta,
    purchasedMeta,
    activeTab
  } = props;

  const [currentTab, setCurrentTab] = useState(activeTab);

  const inspectedItems = initialInspectedProperties.map(item => ({
    ...item.property,
    inspectionDetails: item
  }));

  const purchasedItems = initialPurchasedProperties.map(item => ({
    ...item.property,
    purchaseDetails: item
  }));

  const tabs = [
    {
      key: 'inspected',
      label: 'Inspected Properties',
      items: inspectedItems,
      meta: inspectedMeta,
      emptyMessage: 'This buyer has not paid for any property inspections yet.'
    },
    {
      key: 'purchased',
      label: 'Purchased Properties',
      items: purchasedItems,
      meta: purchasedMeta,
      emptyMessage: 'This buyer has not purchased any properties yet.'
    }
  ];

  const activeTabData = tabs.find(tab => tab.key === currentTab) || tabs[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
          Properties for {buyer.fullName}
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Buyer: {buyer.fullName} ({buyer.email}) — Click a metric card below to switch between inspected and purchased properties.
        </p>
      </div>

      <StatsWrapper>
        <Stat
          title="Inspected Properties"
          value={String(inspectedMeta?.total || initialInspectedProperties.length)}
          subtitle="Click to view inspected"
          active={currentTab === "inspected"}
          onClick={() => setCurrentTab("inspected")}
        />
        <Stat
          title="Purchased Properties"
          value={String(purchasedMeta?.total || initialPurchasedProperties.length)}
          subtitle="Click to view purchased"
          active={currentTab === "purchased"}
          onClick={() => setCurrentTab("purchased")}
        />
        <Stat
          title="Active View"
          value={activeTabData.label}
          subtitle={`${activeTabData.items.length} listing(s)`}
        />
      </StatsWrapper>

      <TabbedListingView
        items={activeTabData.items}
        title=""
        tabs={["all"]}
        tabDescription=""
        emptyStateMessage={activeTabData.emptyMessage}
        renderItem={(property: any, index: number) => (
          <PropertyCard key={property?.id || index} property={property} />
        )}
      />
    </div>
  );
};

export default BuyerPropertiesList;