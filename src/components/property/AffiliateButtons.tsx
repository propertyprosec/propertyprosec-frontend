"use client";

import React, { useState } from "react";
import { IUser } from "@/interface/user";
import { IProperty } from "@/interface/property";
import { useCopyToClipboard } from "usehooks-ts";
import { useRouter } from "next/navigation";
import { toast } from "../ui/use-toast";
import { verifyServerResponse } from "@/lib/general";
import {
  addPropertyToShop,
  removePropertyFromShop,
} from "@/actions/affiliates";
import CustomButton from "../buttons/CustomButton";
import { calculateExpectedAffiliateCommission } from "@/lib/affiliateTracker";
import { formatPrice } from "@/lib/payment";
import { Check, Copy, Plus, Store, Trash2 } from "lucide-react";

interface AffiliateButtonsProps {
  user?: IUser;
  property?: IProperty;
  isInAffiliateShop?: boolean;
  propertyId: string;
}

const AffiliateButtons: React.FC<AffiliateButtonsProps> = ({
  user,
  property,
  isInAffiliateShop,
  propertyId,
}) => {
  const [, copyToClipboard] = useCopyToClipboard();
  const [copied, setCopied] = useState(false);
  const [inShop, setInShop] = useState(Boolean(isInAffiliateShop));
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  React.useEffect(() => {
    setInShop(Boolean(isInAffiliateShop));
  }, [isInAffiliateShop]);

  const commissionInfo = calculateExpectedAffiliateCommission(
    property?.price,
    property?.category?.name,
    (property as any)?.commission
  );

  const handleToggleShop = async () => {
    try {
      setLoading(true);
      const data = inShop
        ? await removePropertyFromShop(propertyId)
        : await addPropertyToShop(propertyId);
      verifyServerResponse(data);

      const nextState = !inShop;
      setInShop(nextState);
      router.refresh();

      toast({
        title: nextState ? "Added to My Shop!" : "Removed from My Shop",
        description: nextState
          ? "Property has been added to your curated affiliate shop."
          : "Property has been removed from your affiliate shop.",
        variant: "success",
        duration: 3000,
      });
    } catch (error: any) {
      toast({
        title: "Action Failed",
        description:
          error?.message ||
          `Failed to ${inShop ? "remove" : "add"} property in shop`,
        variant: "destructive",
        duration: 3000,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = () => {
    const baseUrl = window.location.origin;
    const affiliateUrl = `${baseUrl}/properties/${propertyId}?aff=${user?.id}`;

    copyToClipboard(affiliateUrl)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
        toast({
          title: "Referral Link Copied!",
          description: "Share this link with buyers to earn your commission.",
          variant: "success",
          duration: 3000,
        });
      })
      .catch(() => {
        toast({
          title: "Failed to copy!",
          description: "Failed to copy link to clipboard",
          variant: "destructive",
          duration: 3000,
        });
      });
  };

  return (
    <div className="space-y-4 pt-3 border-t border-slate-100">
      {commissionInfo.amount > 0 && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
          <div className="flex items-center gap-2 text-emerald-900">
            <Store className="h-4 w-4 text-emerald-600 shrink-0" />
            <span className="text-xs font-semibold">
              Your Commission ({commissionInfo.ratePercent}%)
            </span>
          </div>
          <span className="text-sm font-bold text-emerald-700">
            {formatPrice(commissionInfo.amount, property?.currency || "NGN")}
          </span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <CustomButton
          variant={inShop ? "destructive" : "primary"}
          className="w-full flex items-center justify-center gap-2"
          onClick={handleToggleShop}
          disabled={loading}
          loading={loading}
        >
          {inShop ? (
            <>
              <Trash2 className="h-4 w-4" />
              <span>Remove from My Shop</span>
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              <span>Add to My Shop</span>
            </>
          )}
        </CustomButton>

        <CustomButton
          onClick={handleCopyLink}
          variant="tertiary"
          className="w-full flex items-center justify-center gap-2"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-emerald-600" />
              <span>Link Copied!</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              <span>Copy Referral Link</span>
            </>
          )}
        </CustomButton>
      </div>
    </div>
  );
};

export default AffiliateButtons;
