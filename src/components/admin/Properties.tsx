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
import { IProperty } from "@/interface/property";
import { IMeta } from "@/interface/general";
import { PROPERTIES_ROUTE } from "@/constants/routes";
import { updatePropertyStatus } from "@/actions/property";
import { formatPrice } from "@/lib/payment";
import { formatDate } from "@/lib/date";
import { resolvePreviewImageUrl } from "@/lib/files";
import { showToaster, verifyServerResponse } from "@/lib/general";
import { cn } from "@/lib/utils";

interface Props {
  properties: IProperty[];
  meta?: IMeta;
}

const getStatusBadgeClass = (status?: string) => {
  switch (status) {
    case "published":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "pending":
    case "draft":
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

const AdminProperties = (props: Props) => {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<IProperty | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const handleApprove = async (property: IProperty) => {
    try {
      setBusyId(property.id);
      const data = await updatePropertyStatus(property.id, "published");
      verifyServerResponse(data);
      showToaster("Property approved", "success");
      router.refresh();
    } catch {
      showToaster("Failed to approve property", "destructive");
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
      const data = await updatePropertyStatus(
        rejectTarget.id,
        "rejected",
        rejectReason.trim()
      );
      verifyServerResponse(data);
      showToaster("Property rejected", "success");
      setRejectTarget(null);
      setRejectReason("");
      router.refresh();
    } catch {
      showToaster("Failed to reject property", "destructive");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <TabbedListingView
        items={props.properties}
        title="Properties Approval"
        subtitle="Review, approve, or reject property listings submitted across the platform."
        tabs={["all", "pending", "published", "sold", "rejected"]}
        tabDescription="Filter property listings by approval status."
        emptyStateMessage="No property listings match this status."
        meta={props.meta}
        renderTable={() => (
          <CustomTable
            tableData={props.properties.map((property) => {
              const imgUrl = resolvePreviewImageUrl(
                property.defaultImageUrl,
                property.files
              );
              const canApprove = ["pending", "draft", "rejected"].includes(
                property.status
              );
              const canReject = ["pending", "draft", "published"].includes(
                property.status
              );
              const isBusy = busyId === property.id;

              return {
                id: property.id,
                property: (
                  <div className="flex items-center gap-3 min-w-[220px]">
                    <div className="w-12 h-10 rounded border border-gray-200 bg-gray-100 overflow-hidden shrink-0">
                      {imgUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={imgUrl}
                          alt={property.title}
                          className="w-full h-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 group-hover:text-primary group-hover:underline truncate max-w-[240px]">
                        {property.title}
                      </p>
                      <p className="text-xs text-gray-500 capitalize">
                        {property.category?.name || property.type || "Property"}
                      </p>
                    </div>
                  </div>
                ),
                owner: (
                  <div className="min-w-[140px]">
                    <p className="text-sm text-gray-800 truncate max-w-[180px]">
                      {property.user?.fullName || "Unknown"}
                    </p>
                    {property.user?.email && (
                      <p className="text-xs text-gray-400 truncate max-w-[180px]">
                        {property.user.email}
                      </p>
                    )}
                  </div>
                ),
                price: (
                  <span className="font-medium text-gray-900 whitespace-nowrap">
                    {formatPrice(property.price)}
                  </span>
                ),
                status: (
                  <span
                    className={cn(
                      "inline-flex items-center capitalize px-2.5 py-0.5 rounded-full text-xs font-medium border",
                      getStatusBadgeClass(property.status)
                    )}
                  >
                    {getStatusLabel(property.status)}
                  </span>
                ),
                submitted: (
                  <span className="text-xs text-gray-500 whitespace-nowrap">
                    {formatDate(property.createdAt, { fallback: "-" })}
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
                        onClick={() => handleApprove(property)}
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
                          setRejectTarget(property);
                          setRejectReason("");
                        }}
                        className="h-8 px-2.5 text-xs rounded-md shadow-none text-red-600 border-red-300 hover:bg-red-50 hover:text-red-700 hover:border-red-400"
                      >
                        Reject
                      </Button>
                    )}
                    <Link
                      href={`${PROPERTIES_ROUTE}/${property.id}`}
                      title="View property details"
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
            rowTitle="Click to view property details"
            onRowClick={(item) => {
              router.push(`${PROPERTIES_ROUTE}/${item.id}`);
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
          rejectTarget ? `Reject "${rejectTarget.title}"` : "Reject Property"
        }
        description="Please enter a reason for rejecting this property listing."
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
              {busyId ? "Rejecting..." : "Reject Property"}
            </Button>
          </div>
        </div>
      </CustomModal>
    </>
  );
};

export default AdminProperties;
