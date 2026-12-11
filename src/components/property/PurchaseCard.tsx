"use client";

import React, { useRef } from "react";
import Image from "next/image";
import BathIcon from "../icons/Bath";
import BedIcon from "../icons/Bed";
import ToiletIcon from "../icons/Toilet";
import Link from "next/link";
import { PROPERTIES_ROUTE } from "@/constants/routes";
import { IProperty, IPropertyPurchase } from "@/interface/property";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/payment";
import { resolvePreviewImageUrl } from "@/lib/files";
import { useUser } from "@/hooks/useUser";
import CustomButton from "../buttons/CustomButton";
import ReceiptDownloader, {
  ReceiptDownloaderRef,
} from "../receipts/PropertyPurchase";

interface Props {
  purchase: IPropertyPurchase;
}

const PurchaseCard = ({ purchase }: Props) => {
  const receiptDownloaderRef = useRef<ReceiptDownloaderRef>(null);

  const handleDownloadReceipt = () => {
    receiptDownloaderRef.current?.downloadReceipt(
      purchase.transactionReference
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return "bg-emerald-600 text-white";
      case "PENDING":
        return "bg-amber-500 text-white";
      case "CANCELLED":
        return "bg-red-600 text-white";
      case "REFUNDED":
        return "bg-sky-600 text-white";
      default:
        return "bg-gray-600 text-white";
    }
  };

  const previewImageUrl = resolvePreviewImageUrl(
    purchase.property?.defaultImageUrl,
    purchase.property?.files
  );

  return (
    <div className="flex flex-col rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm hover:shadow-md transition-all relative">
      <div className="relative h-48 w-full bg-gray-100 overflow-hidden">
        <Link href={`${PROPERTIES_ROUTE}/${purchase.property.id}`} prefetch>
          {previewImageUrl && (
            <Image
              alt={purchase.property.title || "Property image"}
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
              getStatusColor(purchase.purchaseStatus)
            )}
          >
            {purchase.purchaseStatus}
          </span>
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-baseline justify-between gap-2 mb-1">
            <p className="text-base font-bold text-primary">
              {formatPrice(purchase.purchaseAmount)}
            </p>
            <span className="text-xs text-gray-500">
              {new Date(purchase.createdAt).toLocaleDateString()}
            </span>
          </div>

          <Link href={`${PROPERTIES_ROUTE}/${purchase.property.id}`} prefetch>
            <h3 className="font-semibold text-gray-900 hover:text-primary transition-colors line-clamp-1">
              {purchase.property.title}
            </h3>
          </Link>

          <p className="text-xs text-gray-500 mt-1 line-clamp-1">
            {purchase.property.state?.name || purchase.property?.address}
          </p>
        </div>

        <div>
          <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between gap-3 text-xs text-gray-600">
            <div className="inline-flex items-center gap-1.5">
              <BedIcon />
              <span>{purchase.property.bedrooms ?? 0} Beds</span>
            </div>
            <div className="inline-flex items-center gap-1.5">
              <BathIcon />
              <span>{purchase.property.bathrooms ?? 0} Baths</span>
            </div>
            <div className="inline-flex items-center gap-1.5">
              <ToiletIcon />
              <span>{purchase.property.toilets ?? 0} Toilets</span>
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

      <ReceiptDownloader
        ref={receiptDownloaderRef}
        property={purchase.property}
        purchase={purchase}
      />
    </div>
  );
};

export default PurchaseCard;
