"use client";

import React from "react";
import Image from "next/image";
import BathIcon from "../icons/Bath";
import BedIcon from "../icons/Bed";
import ToiletIcon from "../icons/Toilet";
import Link from "next/link";
import { PROPERTIES_ROUTE } from "@/constants/routes";
import { IProperty, parsePropertyMeta } from "@/interface/property";
import { cn } from "@/lib/utils";
import { useUser } from "@/hooks/useUser";
import { formatPrice } from "@/lib/payment";
import { resolvePreviewImageUrl } from "@/lib/files";
import {
  formatPropertyPricePeriod,
  isCommercialPropertyType,
  isLandPropertyType,
} from "@/store/data/property";
import { Building2, Car, FileCheck2, MapPin, Maximize2 } from "lucide-react";

interface Props {
  property: IProperty;
}
const PropertyCard = (props: Props) => {
  const { user } = useUser();
  const { property } = props;

  const categoryName = property.category?.name || "";
  const previewImageUrl = resolvePreviewImageUrl(
    property.defaultImageUrl,
    property.files
  );
  const meta = parsePropertyMeta(property.meta);
  const isLand = isLandPropertyType(property.type);
  const isCommercial = isCommercialPropertyType(property.type);
  const priceSuffix = formatPropertyPricePeriod(
    property.append,
    categoryName,
    true
  );

  const locationText = [
    property.address,
    (property as any).city?.name,
    property.state?.name,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <Link
      href={`${PROPERTIES_ROUTE}/${property.id}`}
      className="group flex flex-col rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm hover:shadow-md hover:border-gray-300 transition-all duration-200"
      prefetch={false}
    >
      {/* Image Header */}
      <div className="relative h-52 w-full overflow-hidden bg-gray-100">
        {previewImageUrl ? (
          <Image
            alt={property.title || "Property image"}
            width={400}
            height={240}
            src={previewImageUrl}
            className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        ) : (
          <div className="h-full w-full flex flex-col items-center justify-center text-gray-400 gap-1.5">
            <Building2 className="w-8 h-8 stroke-[1.5]" />
            <span className="text-xs">No image available</span>
          </div>
        )}

        {/* Top Left Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          {categoryName && (
            <span className="bg-grey9/85 backdrop-blur-sm text-white text-[11px] font-medium px-2.5 py-1 rounded-md capitalize">
              {categoryName.toLowerCase() === "sale"
                ? "For Sale"
                : categoryName.toLowerCase() === "rent"
                ? "For Rent"
                : categoryName}
            </span>
          )}
          {property.user?.subscriptionStatus === "active" && (
            <span className="bg-white/95 backdrop-blur-sm text-gray-900 border border-gray-200/80 text-[11px] font-semibold px-2.5 py-1 rounded-md shadow-sm">
              Featured
            </span>
          )}
        </div>

        {/* Top Right Status Badge */}
        {property.availability === "sold" && (
          <div className="absolute top-3 right-3 bg-red-600 text-white text-[11px] px-2.5 py-1 rounded-md font-semibold tracking-wide uppercase shadow-sm">
            Sold
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-baseline justify-between gap-2 mb-1.5">
            <p className="text-lg font-bold text-primary tracking-tight">
              {formatPrice(property.price, property.currency)}
              {priceSuffix && (
                <span className="text-xs font-normal text-gray-500 ml-0.5">
                  {priceSuffix}
                </span>
              )}
            </p>
            <div className="flex items-center gap-1.5 shrink-0">
              {meta.negotiable && (
                <span className="text-[10px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                  Negotiable
                </span>
              )}
              {property.type && (
                <span className="text-[11px] font-medium capitalize text-gray-600 bg-gray-100 px-2 py-0.5 rounded">
                  {property.type}
                </span>
              )}
            </div>
          </div>

          <h3 className="font-semibold text-gray-900 text-base line-clamp-1 group-hover:text-primary transition-colors">
            {property.title}
          </h3>

          {locationText && (
            <div className="mt-1.5 flex items-center gap-1 text-xs text-gray-500">
              <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
              <span className="line-clamp-1">{locationText}</span>
            </div>
          )}
        </div>

        {/* Specifications Footer */}
        <div
          className={cn(
            {
              "mb-2": user?.role === "affiliate",
            },
            "mt-4 pt-3 border-t border-gray-100 flex items-center justify-between gap-3 text-xs text-gray-600"
          )}
        >
          {isLand ? (
            <>
              <div className="inline-flex items-center gap-1.5">
                <Maximize2 className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                <span>
                  <strong className="font-semibold text-gray-800">
                    {meta.size ? `${meta.size} ${meta.sizeUnit || "sqm"}` : "Land"}
                  </strong>
                </span>
              </div>
              {meta.titleDocument && (
                <div className="inline-flex items-center gap-1.5 truncate">
                  <FileCheck2 className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span className="truncate font-medium text-gray-700">
                    {meta.titleDocument}
                  </span>
                </div>
              )}
            </>
          ) : isCommercial || Number(property.bedrooms || 0) === 0 ? (
            <>
              {meta.size ? (
                <div className="inline-flex items-center gap-1.5">
                  <Maximize2 className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span>
                    <strong className="font-semibold text-gray-800">
                      {meta.size}
                    </strong>{" "}
                    {meta.sizeUnit || "sqm"}
                  </span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5">
                  <BathIcon />
                  <span>
                    <strong className="font-semibold text-gray-800">
                      {property.bathrooms ?? 0}
                    </strong>{" "}
                    Baths
                  </span>
                </div>
              )}
              <div className="inline-flex items-center gap-1.5">
                <ToiletIcon />
                <span>
                  <strong className="font-semibold text-gray-800">
                    {property.toilets ?? 0}
                  </strong>{" "}
                  Toilets
                </span>
              </div>
              {meta.parkingSpaces ? (
                <div className="inline-flex items-center gap-1.5">
                  <Car className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span>
                    <strong className="font-semibold text-gray-800">
                      {meta.parkingSpaces}
                    </strong>{" "}
                    Parking
                  </span>
                </div>
              ) : null}
            </>
          ) : (
            <>
              <div className="inline-flex items-center gap-1.5">
                <BedIcon />
                <span>
                  <strong className="font-semibold text-gray-800">
                    {property.bedrooms ?? 0}
                  </strong>{" "}
                  Beds
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5">
                <BathIcon />
                <span>
                  <strong className="font-semibold text-gray-800">
                    {property.bathrooms ?? 0}
                  </strong>{" "}
                  Baths
                </span>
              </div>
              <div className="inline-flex items-center gap-1.5">
                <ToiletIcon />
                <span>
                  <strong className="font-semibold text-gray-800">
                    {property.toilets ?? 0}
                  </strong>{" "}
                  Toilets
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </Link>
  );
};

export default PropertyCard;
