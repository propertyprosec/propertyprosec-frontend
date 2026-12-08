"use client";

import React from "react";
import { IProperty } from "@/interface/property";
import { IUser } from "@/interface/user";
import { IMeta } from "@/interface/general";
import PropertyCard from "@/components/property/PropertyCard";
import { Stat, StatsWrapper } from "@/components/misc/Stat";
import TabbedListingView from "@/components/misc/TabbedListingView";
import CustomButton from "@/components/buttons/CustomButton";
import { useRouter } from "next/navigation";

interface Props {
  initialProperties: IProperty[];
  user: IUser;
  meta?: IMeta;
  initialStatus?: string;
}

const UserPropertiesList = (props: Props) => {
  const { initialProperties, user, meta, initialStatus } = props;
  const router = useRouter();

  const handleCreateProperty = () => {
    router.push(`/admin/users/${user.id}/properties/create`);
  };

  const tabs = ["all", "draft", "published", "rejected", "sold"];
  const tabLabels = {
    all: "All",
    draft: "Draft", 
    published: "Published",
    rejected: "Rejected",
    sold: "Sold"
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
            Properties for {user.fullName}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1 capitalize">
            Role: {user.role}
          </p>
        </div>
        <CustomButton
          variant="primary"
          className="w-auto px-4 self-start sm:self-auto"
          onClick={handleCreateProperty}
        >
          + Create Property for User
        </CustomButton>
      </div>

      <StatsWrapper>
        <Stat
          title="Total Properties"
          value={String(meta?.total || initialProperties.length)}
          subtitle={`Listed by ${user.fullName}`}
        />
        <Stat
          title="Current Page"
          value={`${meta?.currentPage || 1} of ${meta?.lastPage || 1}`}
          subtitle="Pagination status"
        />
      </StatsWrapper>

      <TabbedListingView
        items={initialProperties}
        title="User Listings"
        tabs={tabs}
        tabDescription={`Filter properties listed by ${user.fullName}`}
        emptyStateMessage={`This user has no ${initialStatus && initialStatus !== "all" ? tabLabels[initialStatus as keyof typeof tabLabels].toLowerCase() + " " : ""}properties yet.`}
        renderItem={(property: IProperty, index: number) => (
          <PropertyCard key={property.id || index} property={property} />
        )}
      />
    </div>
  );
};

export default UserPropertiesList;