"use client";

import React, { useState } from "react";
import {
  InspectionPaymentDetail,
  updateInspectionStatus,
} from "@/services/inspection.service";
import { formatDate } from "@/lib/date";
import { formatPrice } from "@/lib/payment";
import { cn } from "@/lib/utils";
import CustomButton from "../buttons/CustomButton";
import { ArrowLeft, ChevronDown, CheckCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useUser } from "@/hooks/useUser";
import { showToaster } from "@/lib/general";
import { revalidateCacheTags } from "@/actions/cache";

interface Props {
  inspection: InspectionPaymentDetail;
  onUpdate?: (updatedInspection: InspectionPaymentDetail) => void;
  token: string;
}

const InspectionDetails = ({ inspection, onUpdate, token }: Props) => {
  const router = useRouter();
  const { user } = useUser();
  const [isUpdating, setIsUpdating] = useState(false);
  const [currentInspectionStatus, setCurrentInspectionStatus] = useState(
    inspection.inspectionStatus
  );
  const [currentStatus, setCurrentStatus] = useState(inspection.status);
  const [expandedSections, setExpandedSections] = useState({
    inspection: true,
    user: true,
    property: true,
    timeline: true,
  });

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const handleMarkAsCompleted = async () => {
    if (!token) return;

    setIsUpdating(true);
    try {
      const response = await updateInspectionStatus(
        token,
        inspection.id,
        "COMPLETED"
      );

      if (response && response.success) {
        showToaster("Inspection marked as completed successfully!", "success");
        setCurrentInspectionStatus("COMPLETED");
        setCurrentStatus("completed");
        revalidateCacheTags([
          "inspections",
          `inspection-${inspection.id}`,
        ]).catch((error) => {
          console.error("Failed to revalidate inspection tags:", error);
        });
        if (onUpdate) {
          onUpdate({
            ...inspection,
            inspectionStatus: "COMPLETED",
            status: "paid",
          });
        }
      } else {
        showToaster("Failed to update inspection status", "destructive");
      }
    } catch (error) {
      console.error("Error updating inspection status:", error);
      showToaster(
        "An error occurred while updating the inspection status",
        "destructive"
      );
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-gray-200 shadow-xs">
        <div className="flex items-center gap-4">
          <CustomButton
            onClick={() => router.back()}
            variant="outline"
            className="flex items-center text-xs sm:text-sm h-9 px-3.5 w-auto"
          >
            <ArrowLeft className="w-4 h-4 mr-1.5" /> Back
          </CustomButton>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
              Inspection Details
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
              Review payment status, requester information, and property details.
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Inspection Information */}
        <div className="bg-white rounded-2xl shadow-xs border border-gray-200 overflow-hidden">
          <button
            onClick={() => toggleSection("inspection")}
            className="w-full p-5 sm:p-6 flex items-center justify-between bg-gray-50/70 md:bg-transparent border-b border-gray-100 md:cursor-default"
          >
            <h2 className="text-base font-semibold text-gray-900">
              Inspection Information
            </h2>
            <ChevronDown
              className={cn("w-5 h-5 transition-transform md:hidden", {
                "rotate-180": expandedSections.inspection,
              })}
            />
          </button>
          <div
            className={cn("overflow-hidden transition-all duration-200", {
              "max-h-0 md:max-h-none": !expandedSections.inspection,
              "max-h-[1000px] md:max-h-none": expandedSections.inspection,
            })}
          >
            <div className="p-5 sm:p-6 space-y-4">
              <div className="border-b border-gray-100 pb-3">
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount
                </label>
                <p className="text-lg font-bold text-gray-900 mt-0.5">
                  {formatPrice(inspection?.amount as number)}
                </p>
              </div>
              <div className="border-b border-gray-100 pb-3">
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Payment Date
                </label>
                <p className="text-sm font-medium text-gray-900 mt-0.5">
                  {formatDate(inspection.createdAt)}
                </p>
              </div>
              <div className="border-b border-gray-100 pb-3">
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider block mb-1.5">
                  Status
                </label>
                <div className="flex flex-col space-y-2 sm:flex-row sm:items-center sm:space-y-0 sm:space-x-3">
                  <span
                    className={cn(
                      "inline-flex items-center px-3 py-1 rounded-full text-xs font-medium w-fit capitalize",
                      {
                        "bg-emerald-50 text-emerald-700 border border-emerald-200":
                          currentInspectionStatus === "COMPLETED",
                        "bg-amber-50 text-amber-700 border border-amber-200":
                          currentInspectionStatus === "PENDING",
                      }
                    )}
                  >
                    {currentStatus}
                  </span>
                  {user?.role === "admin" &&
                    currentInspectionStatus === "PENDING" && (
                      <CustomButton
                        onClick={handleMarkAsCompleted}
                        disabled={isUpdating}
                        className="flex items-center text-xs px-3.5 py-1.5 h-8 w-auto"
                        variant="primary"
                      >
                        {isUpdating ? (
                          "Updating..."
                        ) : (
                          <>
                            <CheckCircle className="w-3.5 h-3.5 mr-1.5" />
                            Confirm Inspection Completed
                          </>
                        )}
                      </CustomButton>
                    )}
                </div>
              </div>
              {inspection.inspectionReport && (
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider block mb-1">
                    Inspection Report
                  </label>
                  <p className="text-sm text-gray-700 bg-gray-50 border border-gray-100 p-3.5 rounded-xl break-words">
                    {inspection.inspectionReport}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* User Information */}
        <div className="bg-white rounded-2xl shadow-xs border border-gray-200 overflow-hidden">
          <button
            onClick={() => toggleSection("user")}
            className="w-full p-5 sm:p-6 flex items-center justify-between bg-gray-50/70 md:bg-transparent border-b border-gray-100 md:cursor-default"
          >
            <h2 className="text-base font-semibold text-gray-900">
              User Information
            </h2>
            <ChevronDown
              className={cn("w-5 h-5 transition-transform md:hidden", {
                "rotate-180": expandedSections.user,
              })}
            />
          </button>
          <div
            className={cn("overflow-hidden transition-all duration-200", {
              "max-h-0 md:max-h-none": !expandedSections.user,
              "max-h-[1000px] md:max-h-none": expandedSections.user,
            })}
          >
            <div className="p-5 sm:p-6 space-y-4">
              <div className="border-b border-gray-100 pb-3">
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Full Name
                </label>
                <p className="text-sm font-medium text-gray-900 mt-0.5 break-words">
                  {inspection.user?.fullName || inspection.name || "-"}
                </p>
              </div>
              <div className="border-b border-gray-100 pb-3">
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Email
                </label>
                <p className="text-sm font-medium text-gray-900 mt-0.5 break-all">
                  {inspection.user?.email || inspection.email || "-"}
                </p>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Phone Number
                </label>
                <p className="text-sm font-medium text-gray-900 mt-0.5">
                  {inspection.user?.phoneNumber || inspection.phoneNumber || "-"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Property Information */}
        <div className="bg-white rounded-2xl shadow-xs border border-gray-200 xl:col-span-2 overflow-hidden">
          <button
            onClick={() => toggleSection("property")}
            className="w-full p-5 sm:p-6 flex items-center justify-between bg-gray-50/70 md:bg-transparent border-b border-gray-100 md:cursor-default"
          >
            <h2 className="text-base font-semibold text-gray-900">
              Property Information
            </h2>
            <ChevronDown
              className={cn("w-5 h-5 transition-transform md:hidden", {
                "rotate-180": expandedSections.property,
              })}
            />
          </button>
          <div
            className={cn("overflow-hidden transition-all duration-200", {
              "max-h-0 md:max-h-none": !expandedSections.property,
              "max-h-[1000px] md:max-h-none": expandedSections.property,
            })}
          >
            <div className="p-5 sm:p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Property Title
                  </label>
                  <p className="text-sm font-semibold text-gray-900 mt-0.5 break-words">
                    {inspection.property?.title || "-"}
                  </p>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Address
                  </label>
                  <p className="text-sm font-medium text-gray-900 mt-0.5 break-words">
                    {inspection.property?.address || "-"}
                  </p>
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Property Price
                  </label>
                  <p className="text-lg font-bold text-primary mt-0.5">
                    {formatPrice(inspection.property?.price)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Timeline/History Section */}
      <div className="bg-white rounded-2xl shadow-xs border border-gray-200 overflow-hidden">
        <button
          onClick={() => toggleSection("timeline")}
          className="w-full p-5 sm:p-6 flex items-center justify-between bg-gray-50/70 md:bg-transparent border-b border-gray-100 md:cursor-default"
        >
          <h2 className="text-base font-semibold text-gray-900">Timeline</h2>
          <ChevronDown
            className={cn("w-5 h-5 transition-transform md:hidden", {
              "rotate-180": expandedSections.timeline,
            })}
          />
        </button>
        <div
          className={cn("overflow-hidden transition-all duration-200", {
            "max-h-0 md:max-h-none": !expandedSections.timeline,
            "max-h-[1000px] md:max-h-none": expandedSections.timeline,
          })}
        >
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-start space-x-3">
              <div className="w-2.5 h-2.5 bg-primary rounded-full mt-1.5 shrink-0"></div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-900">
                  Inspection Payment Created
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {formatDate(inspection.createdAt)}
                </p>
              </div>
            </div>
            {currentInspectionStatus === "COMPLETED" && (
              <div className="flex items-start space-x-3">
                <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full mt-1.5 shrink-0"></div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-900">
                    Inspection Completed
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {formatDate(inspection.updatedAt)}
                  </p>
                </div>
              </div>
            )}
            {inspection.approvalStatus === "approved" && (
              <div className="flex items-start space-x-3">
                <div className="w-2.5 h-2.5 bg-emerald-600 rounded-full mt-1.5 shrink-0"></div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-900">
                    Inspection Approved
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {formatDate(inspection.updatedAt)}
                  </p>
                </div>
              </div>
            )}
            {inspection.approvalStatus === "rejected" && (
              <div className="flex items-start space-x-3">
                <div className="w-2.5 h-2.5 bg-red-500 rounded-full mt-1.5 shrink-0"></div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-900">
                    Inspection Rejected
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {formatDate(inspection.updatedAt)}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default InspectionDetails;
