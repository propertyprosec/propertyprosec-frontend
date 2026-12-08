import { IProperty } from "@/interface/property";
import React from "react";
import PropertyCard from "./PropertyCard";
import EmptyState from "../misc/Empty";
import { isNotAnEmptyArray } from "@/lib/general";

interface Props {
  properties: IProperty[];
}
const MultipleProperties = (props: Props) => {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {isNotAnEmptyArray(props.properties) ? (
        props.properties.map((property, index) => (
          <PropertyCard key={property.id || index} property={property} />
        ))
      ) : (
        <EmptyState
          title="No properties match your criteria"
          message="Try adjusting your search keywords or resetting the active filters."
        />
      )}
    </div>
  );
};

export default MultipleProperties;
