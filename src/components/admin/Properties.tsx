"use client";

import React from "react";
import TabbedListingView from "../misc/TabbedListingView";
import { IProperty } from "@/interface/property";
import PropertyCard from "../property/PropertyCard";
import { useQueryString } from "@/hooks/useQueryString";

import { IMeta } from "@/interface/general";

interface Props {
  properties: IProperty[];
  meta?: IMeta;
}

const AdminProperties = (props: Props) => {
  return (
    <TabbedListingView
      items={props.properties}
      title="Properties Management"
      subtitle="Review, approve, and manage property listings submitted across the platform."
      tabs={["all", "draft", "published", "sold", "rejected"]}
      tabDescription="Filter property listings by publication status."
      emptyStateMessage="No property listings match this status."
      renderItem={(property: IProperty, index: number) => (
        <PropertyCard key={property.id || index} property={property} />
      )}
      meta={props.meta}
    />
  );
};

export default AdminProperties;
