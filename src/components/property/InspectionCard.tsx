"use client";

import React, { useRef } from "react";
import Image from "next/image";
import BathIcon from "../icons/Bath";
import BedIcon from "../icons/Bed";
import ToiletIcon from "../icons/Toilet";
import Link from "next/link";
import { PROPERTIES_ROUTE } from "@/constants/routes";
import { IPropertyInspection } from "@/interface/property";
import { cn } from "@/lib/utils";
import CustomButton from "../buttons/CustomButton";
import InspectionReceiptDownloader, {
  InspectionReceiptDownloaderRef,
} from "../receipts/InspectionReceiptDownloader";
import { formatPrice } from "@/lib/payment";
import { resolvePreviewImageUrl } from "@/lib/files";
import { formatDate } from "@/lib/date";

interface Props {
  inspection: IPropertyInspection;
}

const InspectionCard = ({ inspection }: Props) => {
  const receiptDownloaderRef = useRef<InspectionReceiptDownloaderRef>(null);

  const handleDownloadReceipt = async () => {
    if (receiptDownloaderRef.current) {
      await receiptDownloaderRef.current.downloadReceipt();
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return "bg-emerald-600 text-white";
      case "PENDING":
        return "bg-amber-500 text-white";
      default:
        return "bg-gray-600 text-white";
    }
  };

  const previewImageUrl = resolvePreviewImageUrl(
    inspection.property?.defaultImageUrl,
    inspection.property?.files
  );

  return (
    <div className="flex flex-col rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm hover:shadow-md transition-all relative">
      <div className="relative h-48 w-full bg-gray-100 overflow-hidden">
        <Link href={`${PROPERTIES_ROUTE}/${inspection.property.id}`} prefetch>
          {previewImageUrl && (
            <Image
              alt={inspection.property.title || "Property image"}
              width={400}
              height={224}
              src={previewImageUrl}
              className="h-full w-full object-cover hover:scale-[1.03] transition-transform duration-300"
            />
          )}
        </Link>
        <div className="absolute top-3 right-3">
          <span
            className={cn(
              "text-[11px] px-2.5 py-1 rounded-md font-semibold uppercase tracking-wide shadow-sm",
              getStatusColor(inspection.inspectionStatus)
            )}
          >
            {inspection.inspectionStatus}
          </span>
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-baseline justify-between gap-2 mb-1">
            <p className="text-base font-bold text-primary">
              {formatPrice(inspection.inspectionAmount)}
            </p>
            <span className="text-xs text-gray-500">
              {formatDate(inspection.createdAt)}
            </span>
          </div>

          <Link href={`${PROPERTIES_ROUTE}/${inspection.property.id}`} prefetch>
            <h3 className="font-semibold text-gray-900 hover:text-primary transition-colors line-clamp-1">
              {inspection.property.title}
            </h3>
          </Link>

          <p className="text-xs text-gray-500 mt-1 line-clamp-1">
            {inspection.property.state?.name || inspection.property?.address}
          </p>
        </div>

        <div>
          <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between gap-3 text-xs text-gray-600">
            <div className="inline-flex items-center gap-1.5">
              <BedIcon />
              <span>{inspection.property.bedrooms ?? 0} Beds</span>
            </div>
            <div className="inline-flex items-center gap-1.5">
              <BathIcon />
              <span>{inspection.property.bathrooms ?? 0} Baths</span>
            </div>
            <div className="inline-flex items-center gap-1.5">
              <ToiletIcon />
              <span>{inspection.property.toilets ?? 0} Toilets</span>
            </div>
          </div>

          <div className="mt-4">
            <CustomButton
              variant="outline"
              onClick={handleDownloadReceipt}
              className="w-full"
            >
              Download Receipt
            </CustomButton>
          </div>
        </div>
      </div>
      <InspectionReceiptDownloader
        ref={receiptDownloaderRef}
        inspection={inspection}
      />
    </div>
  );
};

export default InspectionCard;
