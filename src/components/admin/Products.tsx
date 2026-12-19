"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import TabbedListingView from "../misc/TabbedListingView";
import CustomTable from "../tables/CustomTable";
import CustomModal from "../modal/CustomModal";
import TextArea from "../inputs/TextArea";
import { Button } from "../ui/button";
import { IProduct } from "@/interface/product";
import { IMeta } from "@/interface/general";
import { PRODUCTS_ROUTE } from "@/constants/routes";
import { updateProductStatus } from "@/actions/product";
import { formatPrice } from "@/lib/payment";
import { formatDate } from "@/lib/date";
import { resolvePreviewImageUrl } from "@/lib/files";
import { showToaster, verifyServerResponse } from "@/lib/general";
import { cn } from "@/lib/utils";

interface Props {
  products: IProduct[];
  meta?: IMeta;
}

const getStatusBadgeClass = (status?: string) => {
  switch (status) {
    case "published":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "pending":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "rejected":
      return "bg-red-50 text-red-700 border-red-200";
    default:
      return "bg-gray-100 text-gray-700 border-gray-200";
  }
};

const getStatusLabel = (status?: string) => {
  if (status === "published") return "Approved";
  return status || "pending";
};

const AdminProducts = (props: Props) => {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<IProduct | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const handleApprove = async (product: IProduct) => {
    try {
      setBusyId(product.id);
      const data = await updateProductStatus(product.id, "published");
      verifyServerResponse(data);
      showToaster("Product approved", "success");
      router.refresh();
    } catch {
      showToaster("Failed to approve product", "destructive");
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectSubmit = async () => {
    if (!rejectTarget) return;
    if (rejectReason.trim().length < 5) {
      showToaster("Please enter at least 5 characters for the reason", "destructive");
      return;
    }

    try {
      setBusyId(rejectTarget.id);
      const data = await updateProductStatus(
        rejectTarget.id,
        "rejected",
        rejectReason.trim()
      );
      verifyServerResponse(data);
      showToaster("Product rejected", "success");
      setRejectTarget(null);
      setRejectReason("");
      router.refresh();
    } catch {
      showToaster("Failed to reject product", "destructive");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <TabbedListingView
        items={props.products}
        title="Products Approval"
        subtitle="Review, approve, or reject product listings submitted across the marketplace."
        tabs={["all", "pending", "published", "sold", "rejected"]}
        tabDescription="Filter product listings by approval status."
        emptyStateMessage="No product listings match this status."
        meta={props.meta}
        renderTable={() => (
          <CustomTable
            tableData={props.products.map((product) => {
              const imgUrl = resolvePreviewImageUrl(
                product.defaultImageUrl,
                product.files
              );
              const canApprove = ["pending", "rejected"].includes(
                product.status
              );
              const canReject = ["pending", "published"].includes(
                product.status
              );
              const isBusy = busyId === product.id;

              return {
                id: product.id,
                product: (
                  <div className="flex items-center gap-3 min-w-[220px]">
                    <div className="w-12 h-10 rounded border border-gray-200 bg-gray-100 overflow-hidden shrink-0">
                      {imgUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={imgUrl}
                          alt={product.title}
                          className="w-full h-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 group-hover:text-primary group-hover:underline truncate max-w-[240px]">
                        {product.title}
                      </p>
                      <p className="text-xs text-gray-500">
                        {product.category?.name || "Product"}
                      </p>
                    </div>
                  </div>
                ),
                seller: (
                  <div className="min-w-[140px]">
                    <p className="text-sm text-gray-800 truncate max-w-[180px]">
                      {product.user?.fullName || "Unknown"}
                    </p>
                    {product.user?.email && (
                      <p className="text-xs text-gray-400 truncate max-w-[180px]">
                        {product.user.email}
                      </p>
                    )}
                  </div>
                ),
                price: (
                  <span className="font-medium text-gray-900 whitespace-nowrap">
                    {formatPrice(product.price)}
                  </span>
                ),
                status: (
                  <span
                    className={cn(
                      "inline-flex items-center capitalize px-2.5 py-0.5 rounded-full text-xs font-medium border",
                      getStatusBadgeClass(product.status)
                    )}
                  >
                    {getStatusLabel(product.status)}
                  </span>
                ),
                submitted: (
                  <span className="text-xs text-gray-500 whitespace-nowrap">
                    {formatDate(product.createdAt, { fallback: "-" })}
                  </span>
                ),
                actions: (
                  <div
                    className="flex items-center gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {canApprove && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() => handleApprove(product)}
                        className="h-8 px-2.5 text-xs rounded-md shadow-none text-emerald-700 border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 hover:border-emerald-400"
                      >
                        {isBusy ? "Saving..." : "Approve"}
                      </Button>
                    )}
                    {canReject && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() => {
                          setRejectTarget(product);
                          setRejectReason("");
                        }}
                        className="h-8 px-2.5 text-xs rounded-md shadow-none text-red-600 border-red-300 hover:bg-red-50 hover:text-red-700 hover:border-red-400"
                      >
                        Reject
                      </Button>
                    )}
                    <Link
                      href={`${PRODUCTS_ROUTE}/${product.id}`}
                      title="View product details"
                      className="p-1.5 rounded text-gray-400 hover:text-primary hover:bg-gray-100 transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Link>
                  </div>
                ),
              };
            })}
            hiddenColumns={["id"]}
            isClickable
            rowTitle="Click to view product details"
            onRowClick={(item) => {
              router.push(`${PRODUCTS_ROUTE}/${item.id}`);
            }}
          />
        )}
      />

      <CustomModal
        isShown={Boolean(rejectTarget)}
        setIsShown={(open) => {
          if (!open) {
            setRejectTarget(null);
            setRejectReason("");
          }
        }}
        title={
          rejectTarget ? `Reject "${rejectTarget.title}"` : "Reject Product"
        }
        description="Please enter a reason for rejecting this product listing."
        contentClass="max-w-md"
      >
        <div className="space-y-4">
          <TextArea
            label="Rejection Reason"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Enter reason (minimum 5 characters)..."
            wrapperClassName="mb-0"
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setRejectTarget(null);
                setRejectReason("");
              }}
              disabled={Boolean(busyId)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleRejectSubmit}
              disabled={Boolean(busyId)}
            >
              {busyId ? "Rejecting..." : "Reject Product"}
            </Button>
          </div>
        </div>
      </CustomModal>
    </>
  );
};

export default AdminProducts;
