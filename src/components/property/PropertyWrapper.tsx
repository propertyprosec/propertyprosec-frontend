"use client";

import React from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import PropertyImage from "./PropertyImage";
import PropertyDetails from "./PropertyDetails";
import PropertyCard from "./PropertyCard";
import { PROPERTIES_ROUTE } from "@/constants/routes";
import Image from "next/image";
import { useUser } from "@/hooks/useUser";
import { USER_ROLE } from "@/constants/user";
import { IProperty } from "@/interface/property";
import { useRouter } from "next/navigation";
import { IUserRole } from "@/interface/user";
import { captureAffiliateFromUrl } from "@/lib/affiliateTracker";

interface Props {
  property: IProperty;
  role?: IUserRole;
  isInAffiliateShop?: boolean;
  similarProperties?: IProperty[];
}

const PropertyWrapper = (props: Props) => {
  const { user } = useUser();
  const router = useRouter();

  React.useEffect(() => {
    captureAffiliateFromUrl();
  }, []);

  const canViewFullPropertyDetails = () => {
    if (user?.role === USER_ROLE.ADMIN) return true;
  };
  return (
    <div className="space-y-8">
      <div className="bg-white p-5 sm:p-8 rounded-2xl border border-gray-200 shadow-sm">
        <div className="border-b border-gray-100 mb-6 pb-4 flex items-center justify-between gap-4">
          <button
            type="button"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
            onClick={() => router.back()}
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back to listings</span>
          </button>

          {props.property?.type && (
            <span className="text-xs font-medium capitalize text-gray-500 bg-gray-100 px-2.5 py-1 rounded-md">
              {props.property.type}
            </span>
          )}
        </div>

        <div className="lg:grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 mb-6 lg:mb-0 lg:sticky lg:top-24 lg:self-start">
            <PropertyImage property={props.property} />
          </div>

          <div className="lg:col-span-5">
            <PropertyDetails {...props} />
          </div>
        </div>
      </div>

      {props.similarProperties && props.similarProperties.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg sm:text-xl font-semibold text-gray-900">
              Similar Properties
            </h2>
            <Link
              href={PROPERTIES_ROUTE}
              className="text-sm font-medium text-primary hover:underline"
            >
              View all
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {props.similarProperties.map((item) => (
              <PropertyCard key={item.id} property={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default PropertyWrapper;

interface ChildProps {
  imageSrc: string;
}
const PropertyDetailsBeforeApproval = (props: ChildProps) => {
  return <Image src={props.imageSrc} alt="image" width={350} height={300} />;
};
