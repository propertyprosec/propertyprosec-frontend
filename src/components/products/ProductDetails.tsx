"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { useCopyToClipboard } from "usehooks-ts";
import {
  Check,
  Copy,
  Hash,
  Layers,
  Package,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Store,
  Tag,
  Trash2,
} from "lucide-react";

import CustomButton from "../buttons/CustomButton";
import ActionButton from "../buttons/ActionButton";
import CustomModal from "../modal/CustomModal";
import DeleteSummary from "../modal/DeleteSummary";
import TextArea from "../inputs/TextArea";
import CustomInput from "../inputs/CustomInput";
import {
  Dialog,
  DialogHeader,
  DialogTrigger,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogFooter,
} from "../ui/dialog";
import { DialogClose } from "@radix-ui/react-dialog";

import { USER_ROLE } from "@/constants/user";
import {
  EDIT_PRODUCT_ROUTE,
  MY_PRODUCTS_ROUTE,
  SIGN_IN_ROUTE,
} from "@/constants/routes";
import { useUser } from "@/hooks/useUser";
import {
  formatProductUnit,
  formatProductWarranty,
  IProduct,
  IProductStatus,
  parseProductMeta,
} from "@/interface/product";
import { computeClientEscrowSplit } from "@/interface/order";
import { formatPrice } from "@/lib/payment";
import { getPaymentCallbackUrl } from "@/constants/env";
import { initializeTransactionApi } from "@/services/payment.service";
import {
  extractServerErrorMessage,
  verifyServerResponse,
} from "@/lib/general";
import { getInitials } from "@/lib/user";
import { deleteProduct, updateProduct } from "@/services/product.service";
import { revalidateProductData, updateProductStatus } from "@/actions/product";
import {
  addProductToShop,
  removeProductFromShop,
} from "@/actions/affiliates";
import {
  calculateExpectedAffiliateCommission,
  captureAffiliateFromUrl,
  getStoredAffiliateId,
} from "@/lib/affiliateTracker";
import { toast } from "../ui/use-toast";
import {
  handleCallSeller,
  handleWhatsAppSeller,
} from "../property/propertyHelpers";

interface Props {
  product: IProduct;
  isInAffiliateShop?: boolean;
}

const formatConditionLabel = (condition?: string) => {
  switch (condition) {
    case "new":
      return "New";
    case "used":
      return "Used";
    case "refurbished":
      return "Refurbished";
    default:
      return "Not Applicable";
  }
};

const ProductDetails: React.FC<Props> = ({ product, isInAffiliateShop }) => {
  const { user, token } = useUser();
  const router = useRouter();
  const [, copyToClipboard] = useCopyToClipboard();

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [checkoutAgreed, setCheckoutAgreed] = useState(false);
  const parsedMeta = parseProductMeta(product.meta);
  const availableStock = Math.max(0, Number(product.quantity ?? 1));
  const minOrderQty = Math.max(
    1,
    Math.min(availableStock || 1, Number(parsedMeta.minOrderQuantity || 1))
  );
  const [checkoutQtyInput, setCheckoutQtyInput] = useState<string>(
    String(minOrderQty)
  );
  const [rejectReason, setRejectReason] = useState("");
  const [statusLoading, setStatusLoading] = useState(false);
  const [inShop, setInShop] = useState(Boolean(isInAffiliateShop));
  const [shopLoading, setShopLoading] = useState(false);
  const [copiedAffiliate, setCopiedAffiliate] = useState(false);

  React.useEffect(() => {
    captureAffiliateFromUrl();
  }, []);

  React.useEffect(() => {
    if (showCheckoutModal) {
      setCheckoutQtyInput(String(minOrderQty));
    }
  }, [showCheckoutModal, minOrderQty]);

  React.useEffect(() => {
    if (user) {
      setBuyerName((prev) => prev || user.fullName || "");
      setBuyerEmail((prev) => prev || user.email || "");
      setBuyerPhone((prev) => prev || user.phoneNumber || "");
      setDeliveryAddress((prev) => prev || user.homeAddress || "");
    }
  }, [user]);

  React.useEffect(() => {
    setInShop(Boolean(isInAffiliateShop));
  }, [isInAffiliateShop]);

  const isOwner = !!user && user.id === product.userId;
  const isAdmin = user?.role === USER_ROLE.ADMIN;
  const isAffiliate = user?.role === USER_ROLE.AFFILIATE && !isOwner;
  const isServiceListing =
    product.category?.name?.toLowerCase() === "services";
  const showCondition =
    !isServiceListing && product.condition !== "not_applicable";
  const hasFeatureItems =
    !isServiceListing ||
    showCondition ||
    Boolean(product.model) ||
    Boolean(
      parsedMeta.minOrderQuantity && Number(parsedMeta.minOrderQuantity) > 1
    ) ||
    Boolean(parsedMeta.warranty && parsedMeta.warranty !== "none");
  const canPurchase =
    product.availability === "available" && Number(product.quantity ?? 1) > 0;
  const parsedCheckoutQty = parseInt(checkoutQtyInput, 10);
  const effectiveQty =
    !Number.isNaN(parsedCheckoutQty) && parsedCheckoutQty > 0
      ? parsedCheckoutQty
      : minOrderQty;
  const escrowSplit = computeClientEscrowSplit(
    Number(product.price || 0) * effectiveQty
  );
  const affiliateId = getStoredAffiliateId(user?.id);
  const commissionInfo = calculateExpectedAffiliateCommission(
    product.price,
    product.category?.name,
    (product as any)?.commission
  );

  const locationDisplay = [
    product.address,
    product.city?.name,
    product.state?.name,
  ]
    .filter(Boolean)
    .join(", ");

  const deleteMutation = useMutation({
    mutationFn: deleteProduct,
    onSuccess: () => {
      toast({
        title: "Product deleted successfully",
        variant: "success",
      });
      setShowDeleteModal(false);
      revalidateProductData({ productId: product.id }).catch((error) => {
        console.error("Failed to revalidate product tags:", error);
      });
      router.push(isAdmin ? "/admin/products" : MY_PRODUCTS_ROUTE);
    },
    onError: (error) => {
      const msg =
        extractServerErrorMessage(error) || "Failed to delete product";
      toast({
        title: "Delete failed",
        description: msg,
        variant: "destructive",
      });
    },
  });

  const availabilityMutation = useMutation({
    mutationFn: async (nextAvailability: "available" | "sold") => {
      const formData = new FormData();
      formData.append("availability", nextAvailability);
      return updateProduct({
        formData,
        accessToken: token || "",
        productId: product.id,
      });
    },
    onSuccess: () => {
      toast({
        title: "Product availability updated",
        variant: "success",
      });
      revalidateProductData({ productId: product.id }).catch(() => {});
      router.refresh();
    },
    onError: (error) => {
      const msg =
        extractServerErrorMessage(error) || "Failed to update availability";
      toast({
        title: "Update failed",
        description: msg,
        variant: "destructive",
      });
    },
  });

  const checkoutMutation = useMutation({
    mutationFn: async () => {
      return initializeTransactionApi(token || "", {
        type: "product_purchase",
        amount: escrowSplit.total,
        callbackUrl: getPaymentCallbackUrl("product_purchase"),
        metadata: {
          productId: product.id,
          productTitle: product.title,
          currency: product.currency || "NGN",
          quantity: effectiveQty,
          deliveryAddress: deliveryAddress.trim(),
          fullName: buyerName.trim(),
          email: buyerEmail.trim(),
          phoneNumber: buyerPhone.trim(),
          ...(affiliateId && { affiliateId }),
        },
      });
    },
    onSuccess: (response) => {
      if (response?.data?.authorization_url) {
        setShowCheckoutModal(false);
        router.replace(response.data.authorization_url);
      } else {
        toast({
          title: "Payment Error",
          description: "Failed to initialize escrow payment.",
          variant: "destructive",
        });
      }
    },
    onError: (error) => {
      toast({
        title: "Checkout Failed",
        description:
          extractServerErrorMessage(error) ||
          "Could not initialize product checkout.",
        variant: "destructive",
      });
    },
  });

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyerName.trim() || !buyerEmail.trim() || !buyerPhone.trim() || !deliveryAddress.trim()) {
      toast({
        title: "Missing Details",
        description:
          "Please provide your full name, email, phone number, and delivery address.",
        variant: "destructive",
      });
      return;
    }
    if (
      Number.isNaN(parsedCheckoutQty) ||
      parsedCheckoutQty < minOrderQty ||
      parsedCheckoutQty > availableStock
    ) {
      toast({
        title: "Invalid Quantity",
        description: `Please select a quantity between ${minOrderQty} and ${availableStock}.`,
        variant: "destructive",
      });
      return;
    }
    checkoutMutation.mutate();
  };

  const handleCopyProductUrl = () => {
    const currentUrl =
      typeof window !== "undefined" ? window.location.href.split("?")[0] : "";
    if (!currentUrl) return;

    copyToClipboard(currentUrl)
      .then(() => {
        toast({
          title: "Copied",
          description: "Product link copied to clipboard",
          variant: "success",
          duration: 3000,
        });
      })
      .catch(() => {
        toast({
          title: "Failed to copy",
          description: "Could not copy link to clipboard",
          variant: "destructive",
          duration: 3000,
        });
      });
  };

  const handleToggleShop = async () => {
    try {
      setShopLoading(true);
      const data = inShop
        ? await removeProductFromShop(product.id)
        : await addProductToShop(product.id);
      verifyServerResponse(data);
      const nextState = !inShop;
      setInShop(nextState);
      router.refresh();
      toast({
        title: nextState ? "Added to My Shop!" : "Removed from My Shop",
        description: nextState
          ? "Product has been added to your curated affiliate shop."
          : "Product has been removed from your affiliate shop.",
        variant: "success",
        duration: 3000,
      });
    } catch (error: any) {
      toast({
        title: "Action Failed",
        description:
          error?.message ||
          `Failed to ${inShop ? "remove" : "add"} product in shop`,
        variant: "destructive",
        duration: 3000,
      });
    } finally {
      setShopLoading(false);
    }
  };

  const handleCopyAffiliateProductLink = () => {
    if (!user?.id || typeof window === "undefined") return;
    const affiliateUrl = `${window.location.origin}/products/${product.id}?aff=${user.id}`;
    copyToClipboard(affiliateUrl)
      .then(() => {
        setCopiedAffiliate(true);
        setTimeout(() => setCopiedAffiliate(false), 2500);
        toast({
          title: "Referral Link Copied!",
          description: "Share this link with buyers to earn your 2.5% commission.",
          variant: "success",
          duration: 3000,
        });
      })
      .catch(() => {
        toast({
          title: "Failed to copy",
          description: "Could not copy referral link",
          variant: "destructive",
          duration: 3000,
        });
      });
  };

  const handleAdminPublish = async () => {
    try {
      setStatusLoading(true);
      const data = await updateProductStatus(product.id, "published");
      verifyServerResponse(data);
      toast({
        title: "Success",
        description: "Product published",
        variant: "success",
        duration: 3000,
      });
      router.refresh();
    } catch {
      toast({
        title: "Failed",
        description: "Failed to publish product",
        variant: "destructive",
        duration: 3000,
      });
    } finally {
      setStatusLoading(false);
    }
  };

  const handleAdminReject = async () => {
    if (rejectReason.trim().length < 5) {
      toast({
        title: "Reason required",
        description: "Please enter a minimum of 5 characters",
        variant: "destructive",
        duration: 3000,
      });
      return;
    }

    try {
      setStatusLoading(true);
      const data = await updateProductStatus(
        product.id,
        "rejected",
        rejectReason
      );
      verifyServerResponse(data);
      toast({
        title: "Success",
        description: "Product rejected",
        variant: "success",
        duration: 3000,
      });
      setRejectReason("");
      router.refresh();
    } catch {
      toast({
        title: "Failed",
        description: "Failed to reject product",
        variant: "destructive",
        duration: 3000,
      });
    } finally {
      setStatusLoading(false);
    }
  };

  const publishableStatuses: IProductStatus[] = [
    "draft",
    "pending",
    "rejected",
  ];
  const rejectableStatuses: IProductStatus[] = [
    "published",
    "draft",
    "pending",
  ];

  return (
    <div>
      {/* Header Details */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {product.category?.name && (
            <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-primary/10 text-primary">
              {product.category.name}
            </span>
          )}
          {product.subcategory?.name && (
            <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-700">
              {product.subcategory.name}
            </span>
          )}
          <span
            className={`px-2.5 py-1 rounded-md text-xs font-semibold capitalize ${
              product.availability === "available"
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "bg-red-50 text-red-700 border border-red-200"
            }`}
          >
            {product.availability || "Available"}
          </span>
          {showCondition && (
            <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-700">
              {formatConditionLabel(product.condition)}
            </span>
          )}
        </div>

        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
            {product.title}
          </h1>
          {locationDisplay && (
            <p className="text-sm text-gray-500 mt-1">{locationDisplay}</p>
          )}
        </div>

        <div className="p-4 rounded-xl bg-gray-50 border border-gray-200/80 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-gray-500 mb-0.5">
              {isServiceListing ? "Service Rate" : "Unit Price"}
            </p>
            <p className="text-2xl font-bold text-primary tracking-tight">
              {formatPrice(product.price, product.currency || "NGN")}
              {parsedMeta.unit && parsedMeta.unit !== "piece" && (
                <span className="text-sm font-normal text-gray-500 ml-1">
                  / {formatProductUnit(parsedMeta.unit)}
                </span>
              )}
            </p>
          </div>
          {product.negotiable && (
            <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Negotiable
            </span>
          )}
        </div>
      </div>

      {/* Feature Row */}
      {hasFeatureItems && (
        <div className="my-5 grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded-xl border border-gray-200 bg-white text-xs text-gray-600">
          {showCondition && (
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-gray-400 shrink-0" />
              <div>
                <p className="text-[10px] uppercase text-gray-400">Condition</p>
                <p className="font-semibold text-gray-800">
                  {formatConditionLabel(product.condition)}
                </p>
              </div>
            </div>
          )}
          {!isServiceListing && (
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-gray-400 shrink-0" />
              <div>
                <p className="text-[10px] uppercase text-gray-400">Stock</p>
                <p className="font-semibold text-gray-800">
                  {product.quantity ?? 1} available
                </p>
              </div>
            </div>
          )}
          {!isServiceListing && (
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-gray-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] uppercase text-gray-400">Brand</p>
                <p className="font-semibold text-gray-800 truncate">
                  {product.brand || "Standard"}
                </p>
              </div>
            </div>
          )}
          {product.model && (
            <div className="flex items-center gap-2">
              <Hash className="w-4 h-4 text-gray-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] uppercase text-gray-400">Model</p>
                <p className="font-semibold text-gray-800 truncate">
                  {product.model}
                </p>
              </div>
            </div>
          )}
          {parsedMeta.minOrderQuantity &&
            Number(parsedMeta.minOrderQuantity) > 1 && (
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-gray-400 shrink-0" />
                <div>
                  <p className="text-[10px] uppercase text-gray-400">
                    Min. Order
                  </p>
                  <p className="font-semibold text-gray-800">
                    {parsedMeta.minOrderQuantity}{" "}
                    {formatProductUnit(parsedMeta.unit)}(s)
                  </p>
                </div>
              </div>
            )}
          {parsedMeta.warranty && parsedMeta.warranty !== "none" && (
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-gray-400 shrink-0" />
              <div>
                <p className="text-[10px] uppercase text-gray-400">Warranty</p>
                <p className="font-semibold text-gray-800">
                  {formatProductWarranty(parsedMeta.warranty)}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Description */}
      <div className="mb-5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
          Description
        </h3>
        <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
          {product.description}
        </p>
      </div>

      {/* Specifications */}
      {product.specifications && (
        <div className="mb-5 p-4 rounded-xl bg-gray-50 border border-gray-200/80">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
            Technical Specifications
          </h3>
          <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
            {product.specifications}
          </p>
        </div>
      )}

      {/* Owner Status Notice */}
      {isOwner && !isAdmin && (
        <div className="mb-5 p-3.5 rounded-xl bg-gray-50 border border-gray-200 text-sm">
          <p className="text-gray-700">
            Approval Status:{" "}
            <span className="font-semibold uppercase text-gray-900">
              {product.status}
            </span>
          </p>
          {product.status === "rejected" && parsedMeta?.rejectedReason && (
            <p className="text-red-600 mt-1 text-xs">
              Rejection Reason:{" "}
              <span className="font-semibold">{parsedMeta.rejectedReason}</span>
            </p>
          )}
        </div>
      )}

      {/* Seller Information */}
      {product.user && (
        <div className="mb-6 p-4 bg-gray-50 border border-gray-200/80 rounded-xl">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2.5">
            Sold By
          </h3>
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 bg-primary/10 text-primary rounded-full flex items-center justify-center text-xs font-bold shrink-0">
              {getInitials(product.user.fullName || product.user.email)}
            </div>
            <div>
              <p className="text-sm text-gray-900 font-semibold">
                {product.user.fullName || product.user.email}
              </p>
              {product.user.phoneNumber && user && (
                <p className="text-xs text-gray-500">
                  {product.user.phoneNumber}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Admin Controls */}
      {isAdmin && (
        <div className="mb-6">
          <div className="mb-4 rounded-xl border border-gray-200/80 bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Approval Status
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
                  product.status === "published"
                    ? "bg-emerald-50 text-emerald-700"
                    : product.status === "pending"
                      ? "bg-amber-50 text-amber-700"
                      : product.status === "rejected"
                        ? "bg-red-50 text-red-700"
                        : "bg-gray-100 text-gray-600"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    product.status === "published"
                      ? "bg-emerald-500"
                      : product.status === "pending"
                        ? "bg-amber-500"
                        : product.status === "rejected"
                          ? "bg-red-500"
                          : "bg-gray-400"
                  }`}
                />
                {product.status}
              </span>
            </div>
            {product.status === "rejected" && (
              <div className="mt-3 rounded-lg bg-red-50/70 px-3 py-2 text-xs text-red-800">
                <span className="font-semibold">Reject reason: </span>
                {parsedMeta?.rejectedReason ?? "N/A"}
              </div>
            )}
          </div>

          <div className="flex gap-3 [&>*]:flex-1">
            {publishableStatuses.includes(product.status) && (
              <ActionButton
                text="Approve"
                className="w-full shadow-none"
                loading={statusLoading}
                onClick={handleAdminPublish}
              />
            )}
            {rejectableStatuses.includes(product.status) && (
              <Dialog>
                <DialogTrigger asChild>
                  <ActionButton
                    text="Reject"
                    className="w-full shadow-none"
                    loading={statusLoading}
                    variant="destructive"
                  />
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Reject Product</DialogTitle>
                    <DialogDescription>
                      Please enter a reason for rejecting this product
                    </DialogDescription>
                  </DialogHeader>

                  <div>
                    <TextArea
                      label="Reason"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                    />
                  </div>

                  <DialogFooter>
                    <div className="flex gap-4 mt-5">
                      <DialogClose asChild>
                        <ActionButton
                          text="Cancel"
                          variant="secondary"
                          loading={statusLoading}
                        />
                      </DialogClose>

                      <ActionButton
                        text="Reject"
                        variant="destructive"
                        onClick={handleAdminReject}
                        loading={statusLoading}
                      />
                    </div>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>
      )}

      {/* Owner Actions */}
      {(isOwner || isAdmin) && (
        <div className="mb-6 space-y-3 border-t border-gray-100 pt-5">
          {product.availability !== "sold" && (
            <ActionButton
              text="Edit Product"
              className="w-full"
              onClick={() => router.push(`${EDIT_PRODUCT_ROUTE}/${product.id}`)}
            />
          )}

          {isOwner && (
            <ActionButton
              text={
                product.availability === "sold"
                  ? "Mark as Available"
                  : "Mark as Sold"
              }
              variant="secondary"
              className="w-full"
              loading={availabilityMutation.isPending}
              onClick={() =>
                availabilityMutation.mutate(
                  product.availability === "sold" ? "available" : "sold"
                )
              }
            />
          )}

          <ActionButton
            text="Delete"
            variant="secondary"
            className="w-full text-red-600 border-red-200 hover:bg-red-50"
            onClick={() => setShowDeleteModal(true)}
          />
        </div>
      )}

      {/* Affiliate Controls */}
      {isAffiliate && (
        <div className="mb-6 space-y-4 pt-3 border-t border-slate-100">
          {commissionInfo.amount > 0 && (
            <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3">
              <div className="flex items-center gap-2 text-emerald-900">
                <Store className="h-4 w-4 text-emerald-600 shrink-0" />
                <span className="text-xs font-semibold">
                  Your Commission ({commissionInfo.ratePercent}%)
                </span>
              </div>
              <span className="text-sm font-bold text-emerald-700">
                {formatPrice(commissionInfo.amount, product.currency || "NGN")}
              </span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3">
            <CustomButton
              variant={inShop ? "destructive" : "primary"}
              className="w-full flex items-center justify-center gap-2"
              onClick={handleToggleShop}
              disabled={shopLoading}
              loading={shopLoading}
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
              onClick={handleCopyAffiliateProductLink}
              variant="tertiary"
              className="w-full flex items-center justify-center gap-2"
            >
              {copiedAffiliate ? (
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
      )}

      {/* Logged-in Non-Owner Actions */}
      {user && !isOwner && !isAdmin && !isAffiliate && (
        <div className="space-y-3">
          {canPurchase && (
            <ActionButton
              text={`Buy Now (Escrow) — ${formatPrice(
                escrowSplit.total,
                product.currency || "NGN"
              )}`}
              onClick={() => setShowCheckoutModal(true)}
            />
          )}
          <div className="md:flex gap-6 mb-4">
            <ActionButton
              text="Call Seller"
              variant="secondary"
              onClick={() => handleCallSeller(product.user?.phoneNumber)}
            />
            <ActionButton
              text="WhatsApp Seller"
              variant="secondary"
              onClick={() => handleWhatsAppSeller(product.user?.phoneNumber)}
            />
          </div>
          <ActionButton
            text="Copy Product Link"
            variant="secondary"
            onClick={handleCopyProductUrl}
          />
        </div>
      )}

      {/* Guest Actions */}
      {!user && (
        <div className="space-y-3">
          {canPurchase && (
            <ActionButton
              text={`Buy Now (Escrow) — ${formatPrice(
                escrowSplit.total,
                product.currency || "NGN"
              )}`}
              onClick={() => router.push(SIGN_IN_ROUTE)}
            />
          )}
          <div className="md:flex gap-6 mb-4">
            <ActionButton
              text="Call Seller"
              variant="secondary"
              onClick={() => router.push(SIGN_IN_ROUTE)}
            />
            <ActionButton
              text="WhatsApp Seller"
              variant="secondary"
              onClick={() => router.push(SIGN_IN_ROUTE)}
            />
          </div>
          <ActionButton
            text="Copy Product Link"
            variant="secondary"
            onClick={handleCopyProductUrl}
          />
        </div>
      )}

      {/* Escrow Product Checkout Modal */}
      <CustomModal
        title="Product Escrow Checkout"
        isShown={showCheckoutModal}
        setIsShown={setShowCheckoutModal}
        contentClass="max-w-lg"
      >
        <form onSubmit={handleCheckoutSubmit} className="space-y-4">
          <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-2 text-xs">
            <p className="text-sm font-semibold text-gray-900">
              {product.title}
            </p>
            <div className="flex justify-between text-gray-600 pt-2 border-t border-gray-200">
              <span>
                Product Price{" "}
                {effectiveQty > 1
                  ? `(${effectiveQty} × ${formatPrice(
                      product.price,
                      product.currency || "NGN"
                    )})`
                  : ""}
              </span>
              <span>
                {formatPrice(escrowSplit.price, product.currency || "NGN")}
              </span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>VAT (7.5%)</span>
              <span>
                {formatPrice(escrowSplit.vat, product.currency || "NGN")}
              </span>
            </div>
            <div className="flex justify-between font-semibold text-gray-900 pt-2 border-t border-gray-200 text-sm">
              <span>Total Payable to Escrow</span>
              <span>
                {formatPrice(escrowSplit.total, product.currency || "NGN")}
              </span>
            </div>
          </div>

          {availableStock > 1 && (
            <div>
              <CustomInput
                label={`Quantity (${formatProductUnit(parsedMeta.unit)})`}
                type="number"
                min={minOrderQty}
                max={availableStock}
                value={checkoutQtyInput}
                onChange={(e) => setCheckoutQtyInput(e.target.value)}
                onBlur={() => {
                  const val = parseInt(checkoutQtyInput, 10);
                  const clamped = Number.isNaN(val)
                    ? minOrderQty
                    : Math.max(minOrderQty, Math.min(availableStock, val));
                  setCheckoutQtyInput(String(clamped));
                }}
              />
              <p className="text-[11px] text-gray-500 mt-1">
                Min order: {minOrderQty} • Available stock: {availableStock}
              </p>
            </div>
          )}

          <p className="text-xs text-gray-500 leading-relaxed">
            Prosec holds your payment safely in escrow and shares your contact &
            delivery details with the vendor so they can deliver directly to
            you.
          </p>

          <CustomInput
            label="Full Name"
            value={buyerName}
            onChange={(e) => setBuyerName(e.target.value)}
            placeholder="Enter your full name"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <CustomInput
              label="Email"
              type="email"
              value={buyerEmail}
              onChange={(e) => setBuyerEmail(e.target.value)}
              placeholder="Enter email"
            />
            <CustomInput
              label="Phone Number"
              type="tel"
              value={buyerPhone}
              onChange={(e) => setBuyerPhone(e.target.value)}
              placeholder="Enter phone number"
            />
          </div>

          <TextArea
            label="Delivery Address"
            value={deliveryAddress}
            onChange={(e) => setDeliveryAddress(e.target.value)}
            placeholder="Enter your full street address, city, and state for vendor delivery"
          />

          <label className="flex cursor-pointer items-start gap-2.5 text-xs text-gray-600">
            <input
              type="checkbox"
              checked={checkoutAgreed}
              onChange={(e) => setCheckoutAgreed(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-gray-300 accent-primary"
            />
            <span>
              I confirm that I am paying{" "}
              {formatPrice(escrowSplit.total, product.currency || "NGN")}{" "}
              (including 7.5% VAT) into Prosec escrow.
            </span>
          </label>

          <div className="flex justify-end gap-3 pt-2">
            <CustomButton
              type="button"
              variant="secondary"
              onClick={() => setShowCheckoutModal(false)}
            >
              Cancel
            </CustomButton>
            <CustomButton
              type="submit"
              loading={checkoutMutation.isPending}
              disabled={!checkoutAgreed || checkoutMutation.isPending}
            >
              Pay with Paystack
            </CustomButton>
          </div>
        </form>
      </CustomModal>

      {/* Delete Confirmation Modal */}
      <CustomModal
        title="Delete Product"
        isShown={showDeleteModal}
        setIsShown={setShowDeleteModal}
      >
        <div>
          <div className="mb-6">
            <DeleteSummary
              itemName={product.title}
              details={[product.address || ""]}
              consequences={[
                "The product and its photos will be removed from the marketplace.",
                "Buyers will no longer be able to view it or contact you about it.",
              ]}
            />
          </div>
          <div className="flex gap-4">
            <CustomButton
              variant="secondary"
              className="flex-1"
              onClick={() => setShowDeleteModal(false)}
            >
              Cancel
            </CustomButton>
            <CustomButton
              variant="destructive"
              className="flex-1"
              onClick={() =>
                deleteMutation.mutate({
                  accessToken: token || "",
                  productId: product.id,
                })
              }
              loading={deleteMutation.isPending}
            >
              Delete
            </CustomButton>
          </div>
        </div>
      </CustomModal>
    </div>
  );
};

export default ProductDetails;
