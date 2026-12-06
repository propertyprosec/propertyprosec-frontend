"use client";

import React, { useMemo, useState } from "react";
import { ILoanFile, ILoanWithDetails } from "@/interface/loan";
import { formatDate } from "@/lib/date";
import { formatPrice } from "@/lib/payment";
import Status from "../misc/Status";
import CustomButton from "../buttons/CustomButton";
import {
  approveLoan,
  rejectLoan,
  disburseLoan,
} from "@/services/admin.service";
import { useRouter } from "next/navigation";
import { ADMIN_LOANS_ROUTE } from "@/constants/routes";
import { Badge } from "../ui/badge";
import { Separator } from "../ui/separator";
import { Button } from "../ui/button";
import { useSession } from "next-auth/react";
import { useToast } from "../ui/use-toast";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  DollarSign,
  FileText,
  CheckCircle,
  XCircle,
  ArrowLeft,
  Download,
  AlertCircle,
  Clock,
  CreditCard,
  Shield,
  Home,
  Users,
  Briefcase,
  ChevronDown,
  ChevronUp,
  Eye,
} from "lucide-react";
import { revalidateCacheTags } from "@/actions/cache";

interface Props {
  loan: ILoanWithDetails;
}

const formatLoanFileType = (type: string) =>
  type
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

const LoanDetail = ({ loan }: Props) => {
  const router = useRouter();
  const { data: session } = useSession();
  const { toast } = useToast();
  const [isApproving, setIsApproving] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [isDisbursing, setIsDisbursing] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [showDisburseDialog, setShowDisburseDialog] = useState(false);
  const [disbursementMethod, setDisbursementMethod] = useState("bank_transfer");
  const [disbursementDetails, setDisbursementDetails] = useState("");
  const [loanStatus, setLoanStatus] = useState(loan.loanStatus);
  const [expandedSections, setExpandedSections] = useState<
    Record<string, boolean>
  >({
    personal: true,
    bank: false,
    employment: false,
    guarantor: false,
    landlord: false,
    other: false,
  });
  const [actionFeedback, setActionFeedback] = useState<{
    type: "success" | "error" | null;
    message: string;
  }>({ type: null, message: "" });

  const revalidateLoanData = () => {
    revalidateCacheTags([
      "admin-loan-requests",
      "admin-loan-stats",
      `admin-loan-${loan.id}`,
      `loan-${loan.id}`,
      "user-loans",
    ]).catch((error) => {
      console.error("Failed to revalidate loan tags:", error);
    });
  };

  const applicationFiles = useMemo<ILoanFile[]>(() => {
    const requestFiles = loan.loanRequest?.files ?? [];
    const loanFiles = loan.files ?? [];
    const unique = new Map<string, ILoanFile>();

    [...requestFiles, ...loanFiles].forEach((file) => {
      if (file && !unique.has(file.id)) {
        unique.set(file.id, file);
      }
    });

    return Array.from(unique.values());
  }, [loan]);

  const filesByType = useMemo(() => {
    return applicationFiles.reduce<Record<string, ILoanFile[]>>(
      (grouped, file) => {
        const key = file.fileType || "other";
        if (!grouped[key]) {
          grouped[key] = [];
        }
        grouped[key]?.push(file);
        return grouped;
      },
      {}
    );
  }, [applicationFiles]);

  const parsedMeta = useMemo(() => {
    if (!loan.meta) return null;
    try {
      return JSON.parse(loan.meta);
    } catch {
      return null;
    }
  }, [loan.meta]);

  const disbursementTarget: "applicant" | "landlord" =
    parsedMeta?.disbursementTarget ||
    (loan.landlord ? "landlord" : "applicant");

  const otherFiles = filesByType.other ?? [];
  const hasOtherInformationSection = Boolean(
    loan.loanRequest?.noOfRooms ||
      loan.loanRequest?.noOfYears ||
      loan.loanRequest?.reasonForLoanRequest ||
      otherFiles.length > 0
  );

  const toggleSection = (section: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const handleApproveLoan = async () => {
    if (!session?.accessToken) {
      toast({
        title: "Authentication Error",
        description: "Please log in to continue.",
        variant: "destructive",
      });
      return;
    }

    setIsApproving(true);
    setActionFeedback({ type: null, message: "" });

    try {
      const response = await approveLoan(session.accessToken, loan.id);
      if (response?.success) {
        setLoanStatus("approved");
        setActionFeedback({
          type: "success",
          message: `Loan application for ${formatPrice(
            Number(loan.loanAmount)
          )} has been approved successfully. The applicant will be notified.`,
        });

        toast({
          title: "Loan Approved",
          description: "The loan application has been approved successfully.",
          variant: "default",
        });

        revalidateLoanData();

        setTimeout(() => {
          router.push(ADMIN_LOANS_ROUTE);
        }, 2000);
      } else {
        throw new Error("Failed to approve loan");
      }
    } catch (error) {
      setActionFeedback({
        type: "error",
        message: "Failed to approve loan. Please try again.",
      });

      toast({
        title: "Approval Failed",
        description: "Failed to approve loan. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsApproving(false);
    }
  };

  const handleRejectLoan = async () => {
    if (!session?.accessToken) {
      toast({
        title: "Authentication Error",
        description: "Please log in to continue.",
        variant: "destructive",
      });
      return;
    }

    if (!rejectionReason.trim()) {
      toast({
        title: "Rejection Reason Required",
        description:
          "Please provide a reason for rejecting this loan application.",
        variant: "destructive",
      });
      return;
    }

    setIsRejecting(true);
    setActionFeedback({ type: null, message: "" });

    try {
      const response = await rejectLoan(
        session.accessToken,
        loan.id,
        rejectionReason
      );
      if (response?.success) {
        setLoanStatus("rejected");
        setActionFeedback({
          type: "success",
          message: `Loan application for ${formatPrice(
            Number(loan.loanAmount)
          )} has been rejected. The applicant has been notified with the provided reason.`,
        });

        toast({
          title: "Loan Rejected",
          description:
            "The loan application has been rejected and the applicant has been notified.",
          variant: "default",
        });

        revalidateLoanData();

        setTimeout(() => {
          router.push(ADMIN_LOANS_ROUTE);
        }, 2000);
      } else {
        throw new Error("Failed to reject loan");
      }
    } catch (error) {
      setActionFeedback({
        type: "error",
        message: "Failed to reject loan. Please try again.",
      });

      toast({
        title: "Rejection Failed",
        description: "Failed to reject loan. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsRejecting(false);
      setShowRejectDialog(false);
    }
  };

  const handleDisburseLoan = async () => {
    if (!session?.accessToken) {
      toast({
        title: "Authentication Error",
        description: "Please log in to continue.",
        variant: "destructive",
      });
      return;
    }

    setIsDisbursing(true);
    setActionFeedback({ type: null, message: "" });

    try {
      const response = await disburseLoan(session.accessToken, loan.id, {
        disbursementMethod,
        disbursementDetails: disbursementDetails.trim(),
        disbursementAmount: loan.loanAmount,
      });
      if (response?.success) {
        setLoanStatus("disbursed");
        setShowDisburseDialog(false);
        setActionFeedback({
          type: "success",
          message: `Loan of ${formatPrice(
            Number(loan.loanAmount)
          )} has been successfully disbursed to the applicant. The transaction has been processed.`,
        });

        toast({
          title: "Loan Disbursed",
          description:
            "The loan has been successfully disbursed to the applicant.",
          variant: "default",
        });

        revalidateLoanData();

        setTimeout(() => {
          router.push(ADMIN_LOANS_ROUTE);
        }, 3000);
      } else {
        throw new Error("Failed to disburse loan");
      }
    } catch (error) {
      setActionFeedback({
        type: "error",
        message:
          "Failed to disburse loan. Please try again or contact technical support.",
      });

      toast({
        title: "Disbursement Failed",
        description: "Failed to disburse loan. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsDisbursing(false);
    }
  };

  const getLoanStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "pending";
      case "approved":
        return "active";
      case "rejected":
        return "inactive";
      case "disbursed":
        return "active";
      default:
        return "inactive";
    }
  };

  const getLoanStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "pending":
        return "secondary";
      case "approved":
        return "default";
      case "rejected":
        return "destructive";
      case "disbursed":
        return "outline";
      default:
        return "secondary";
    }
  };

  const getLoanStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="w-4 h-4" />;
      case "approved":
        return <CheckCircle className="w-4 h-4 text-green-600" />;
      case "rejected":
        return <XCircle className="w-4 h-4 text-red-600" />;
      case "disbursed":
        return <CheckCircle className="w-4 h-4 text-blue-600" />;
      default:
        return <AlertCircle className="w-4 h-4" />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-4 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Action Feedback Banner */}
        {actionFeedback.type && (
          <div
            className={`p-4 rounded-lg border-l-4 transition-all duration-500 ease-in-out ${
              actionFeedback.type === "success"
                ? "bg-green-50 border-green-400 text-green-800"
                : "bg-red-50 border-red-400 text-red-800"
            }`}
          >
            <div className="flex items-center gap-3">
              {actionFeedback.type === "success" ? (
                <CheckCircle className="w-5 h-5 text-green-600 animate-bounce" />
              ) : (
                <XCircle className="w-5 h-5 text-red-600 animate-pulse" />
              )}
              <div>
                <h4 className="font-medium">
                  {actionFeedback.type === "success"
                    ? "Action Completed Successfully"
                    : "Action Failed"}
                </h4>
                <p className="text-sm mt-1">{actionFeedback.message}</p>
              </div>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="bg-white rounded-lg border shadow-sm p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                onClick={() => router.push(ADMIN_LOANS_ROUTE)}
                className="flex items-center gap-2 hover:bg-gray-100"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Back to Loans</span>
              </Button>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                  Loan Application Details
                </h1>
                {/* <p className="text-sm text-gray-600 mt-1">
                  Application ID: {loan.id.slice(-8).toUpperCase()}
                </p> */}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge
                variant={getLoanStatusBadgeVariant(loanStatus)}
                className="text-sm flex items-center gap-1"
              >
                {getLoanStatusIcon(loanStatus)}
                {loanStatus.toUpperCase()}
              </Badge>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
          {/* Main Content */}
          <div className="xl:col-span-3 space-y-6">
            {/* Loan Summary */}
            <div className="bg-white rounded-lg border shadow-sm p-4 sm:p-6">
              <div className="flex items-center gap-2 mb-6">
                <DollarSign className="w-5 h-5 text-blue-600" />
                <h2 className="text-lg font-semibold">Loan Summary</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div className="p-4 bg-blue-50 rounded-lg">
                  <p className="text-sm text-gray-600 mb-1">Loan Amount</p>
                  <p className="text-xl font-bold text-blue-600">
                    {formatPrice(Number(loan.loanAmount))}
                  </p>
                </div>
                <div className="p-4 bg-green-50 rounded-lg">
                  <p className="text-sm text-gray-600 mb-1">Duration</p>
                  <p className="text-lg font-semibold text-green-600">
                    {loan.loanDuration}
                  </p>
                </div>
                <div className="p-4 bg-purple-50 rounded-lg">
                  <p className="text-sm text-gray-600 mb-1">Interest Rate</p>
                  <p className="text-lg font-semibold text-purple-600">
                    {loan.interestRate}%
                  </p>
                </div>
                <div className="p-4 bg-orange-50 rounded-lg">
                  <p className="text-sm text-gray-600 mb-1">Application Date</p>
                  <p className="text-sm font-medium text-orange-600">
                    {formatDate(loan.createdAt)}
                  </p>
                </div>
              </div>

              {loan.reasonForFunds && (
                <div>
                  <p className="text-sm text-gray-600 mb-2 font-medium">
                    Reason for Funds
                  </p>
                  <div className="p-4 bg-gray-50 rounded-lg border-l-4 border-blue-400">
                    <p className="text-gray-700">{loan.reasonForFunds}</p>
                  </div>
                </div>
              )}

              {loan.loanRequest && (
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {loan.loanRequest.noOfRooms && (
                    <div>
                      <p className="text-sm text-gray-600">Number of Rooms</p>
                      <p className="font-semibold">
                        {loan.loanRequest.noOfRooms}
                      </p>
                    </div>
                  )}
                  {loan.loanRequest.noOfYears && (
                    <div>
                      <p className="text-sm text-gray-600">Number of Years</p>
                      <p className="font-semibold">
                        {loan.loanRequest.noOfYears}
                      </p>
                    </div>
                  )}
                  <div>
                    <p className="text-sm text-gray-600">Request Status</p>
                    <Badge variant="outline">{loan.loanRequest.status}</Badge>
                  </div>
                </div>
              )}
            </div>

            {/* Applicant Information - Collapsible */}
            <div className="bg-white rounded-lg border shadow-sm">
              <button
                onClick={() => toggleSection("personal")}
                className="w-full p-4 sm:p-6 flex items-center justify-between hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <User className="w-5 h-5 text-blue-600" />
                  <h2 className="text-lg font-semibold">
                    Personal Information
                  </h2>
                </div>
                {expandedSections.personal ? (
                  <ChevronUp className="w-5 h-5 text-gray-400" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-gray-400" />
                )}
              </button>
              {expandedSections.personal && (
                <div className="px-4 sm:px-6 pb-4 sm:pb-6 border-t">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                    <div className="flex items-start gap-3">
                      <User className="w-4 h-4 text-gray-500 mt-1" />
                      <div>
                        <p className="text-sm text-gray-600">Full Name</p>
                        <p className="font-medium">
                          {loan.user?.fullName || "N/A"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Mail className="w-4 h-4 text-gray-500 mt-1" />
                      <div>
                        <p className="text-sm text-gray-600">Email</p>
                        <p className="font-medium break-all">
                          {loan.user?.email || "N/A"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Phone className="w-4 h-4 text-gray-500 mt-1" />
                      <div>
                        <p className="text-sm text-gray-600">Phone Number</p>
                        <p className="font-medium">
                          {loan.user?.phoneNumber || "N/A"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <MapPin className="w-4 h-4 text-gray-500 mt-1" />
                      <div>
                        <p className="text-sm text-gray-600">Home Address</p>
                        <p className="font-medium">
                          {(loan.user as any)?.homeAddress || "N/A"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <MapPin className="w-4 h-4 text-gray-500 mt-1" />
                      <div>
                        <p className="text-sm text-gray-600">State of Origin</p>
                        <p className="font-medium">
                          {(loan.user as any)?.stateOfOrigin || "N/A"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <MapPin className="w-4 h-4 text-gray-500 mt-1" />
                      <div>
                        <p className="text-sm text-gray-600">Nationality</p>
                        <p className="font-medium">
                          {(loan.user as any)?.nationality || "N/A"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Users className="w-4 h-4 text-gray-500 mt-1" />
                      <div>
                        <p className="text-sm text-gray-600">Religion</p>
                        <p className="font-medium">
                          {(loan.user as any)?.religion || "N/A"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Shield className="w-4 h-4 text-gray-500 mt-1" />
                      <div>
                        <p className="text-sm text-gray-600">Next of Kin</p>
                        <p className="font-medium">
                          {(loan.user as any)?.nextOfKinName ||
                            (loan.user as any)?.nextOfKin ||
                            "N/A"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Calendar className="w-4 h-4 text-gray-500 mt-1" />
                      <div>
                        <p className="text-sm text-gray-600">Member Since</p>
                        <p className="font-medium">
                          {formatDate(loan.user?.createdAt || "")}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Personal Documents */}
                  {(filesByType.id_card ||
                    filesByType.passport_photograph ||
                    filesByType.utility_bill ||
                    filesByType.personal_photo) && (
                    <div className="mt-4 pt-4 border-t">
                      <p className="text-sm font-medium text-gray-700 mb-3">
                        Personal Documents
                      </p>
                      <div className="space-y-2">
                        {filesByType.id_card?.map((file) => (
                          <div
                            key={file.id}
                            className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <FileText className="w-4 h-4 text-gray-500 flex-shrink-0" />
                              <div className="min-w-0">
                                <p className="font-medium capitalize truncate">
                                  {file.fileName || "ID Card"}
                                </p>
                                <p className="text-xs text-gray-500 truncate">
                                  Uploaded {formatDate(file.createdAt)}
                                </p>
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                window.open(file.fileUrl, "_blank")
                              }
                              className="flex items-center gap-1 flex-shrink-0"
                            >
                              <Eye className="w-4 h-4" />
                              <span className="hidden sm:inline">View</span>
                            </Button>
                          </div>
                        ))}
                        {filesByType.passport_photograph?.map((file) => (
                          <div
                            key={file.id}
                            className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <FileText className="w-4 h-4 text-gray-500 flex-shrink-0" />
                              <div className="min-w-0">
                                <p className="font-medium capitalize truncate">
                                  {file.fileName || "Passport Photograph"}
                                </p>
                                <p className="text-xs text-gray-500 truncate">
                                  Uploaded {formatDate(file.createdAt)}
                                </p>
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                window.open(file.fileUrl, "_blank")
                              }
                              className="flex items-center gap-1 flex-shrink-0"
                            >
                              <Eye className="w-4 h-4" />
                              <span className="hidden sm:inline">View</span>
                            </Button>
                          </div>
                        ))}
                        {filesByType.utility_bill?.map((file) => (
                          <div
                            key={file.id}
                            className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <FileText className="w-4 h-4 text-gray-500 flex-shrink-0" />
                              <div className="min-w-0">
                                <p className="font-medium capitalize truncate">
                                  {file.fileName || "Utility Bill"}
                                </p>
                                <p className="text-xs text-gray-500 truncate">
                                  Uploaded {formatDate(file.createdAt)}
                                </p>
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                window.open(file.fileUrl, "_blank")
                              }
                              className="flex items-center gap-1 flex-shrink-0"
                            >
                              <Eye className="w-4 h-4" />
                              <span className="hidden sm:inline">View</span>
                            </Button>
                          </div>
                        ))}
                        {filesByType.personal_photo?.map((file) => (
                          <div
                            key={file.id}
                            className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <FileText className="w-4 h-4 text-gray-500 flex-shrink-0" />
                              <div className="min-w-0">
                                <p className="font-medium capitalize truncate">
                                  {file.fileName || "Personal Photo"}
                                </p>
                                <p className="text-xs text-gray-500 truncate">
                                  Uploaded {formatDate(file.createdAt)}
                                </p>
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                window.open(file.fileUrl, "_blank")
                              }
                              className="flex items-center gap-1 flex-shrink-0"
                            >
                              <Eye className="w-4 h-4" />
                              <span className="hidden sm:inline">View</span>
                            </Button>
                          </div>
                        ))}
                        
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bank Information */}
            {loan.bank && (
              <div className="bg-white rounded-lg border shadow-sm">
                <button
                  onClick={() => toggleSection("bank")}
                  className="w-full p-4 sm:p-6 flex items-center justify-between hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-green-600" />
                    <h2 className="text-lg font-semibold">
                      Banking Information
                    </h2>
                  </div>
                  {expandedSections.bank ? (
                    <ChevronUp className="w-5 h-5 text-gray-400" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-400" />
                  )}
                </button>
                {expandedSections.bank && (
                  <div className="px-4 sm:px-6 pb-4 sm:pb-6 border-t">
                    <div
                      className={`mt-4 p-3 rounded-lg border text-xs sm:text-sm ${
                        disbursementTarget === "applicant"
                          ? "bg-emerald-50/70 border-emerald-200 text-emerald-900"
                          : "bg-blue-50/70 border-blue-200 text-blue-900"
                      }`}
                    >
                      <span className="font-semibold">
                        Disbursement Destination:
                      </span>{" "}
                      {disbursementTarget === "applicant"
                        ? `Applicant Account — ${loan.bank.bankName} (${loan.bank.salaryAccountNumber})`
                        : `Landlord Account${
                            loan.landlord
                              ? ` — ${loan.landlord.bankName} (${loan.landlord.accountNumber})`
                              : ""
                          }`}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                      <div>
                        <p className="text-sm text-gray-600">Bank Name</p>
                        <p className="font-medium">{loan.bank.bankName}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Account Number</p>
                        <p className="font-medium font-mono">
                          {loan.bank.salaryAccountNumber}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Average Salary</p>
                        <p className="font-medium text-green-600">
                          {formatPrice(loan.bank?.averageSalary || 0)}
                        </p>
                      </div>
                      {loan.bank.nin && (
                        <div>
                          <p className="text-sm text-gray-600">NIN</p>
                          <p className="font-medium font-mono">{loan.bank.nin}</p>
                        </div>
                      )}
                      {loan.bank.bvn && (
                        <div>
                          <p className="text-sm text-gray-600">BVN</p>
                          <p className="font-medium font-mono">{loan.bank.bvn}</p>
                        </div>
                      )}
                    </div>

                    {/* Bank Statement Files */}
                    {filesByType.bank_statement &&
                      filesByType.bank_statement.length > 0 && (
                        <div className="mt-4 pt-4 border-t">
                          <p className="text-sm font-medium text-gray-700 mb-3">
                            Bank Statement
                          </p>
                          <div className="space-y-2">
                            {filesByType.bank_statement.map((file) => (
                              <div
                                key={file.id}
                                className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <FileText className="w-4 h-4 text-gray-500 flex-shrink-0" />
                                  <div className="min-w-0">
                                    <p className="font-medium capitalize truncate">
                                      {file.fileName || "Bank Statement"}
                                    </p>
                                    <p className="text-xs text-gray-500 truncate">
                                      Uploaded {formatDate(file.createdAt)}
                                    </p>
                                  </div>
                                </div>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    window.open(file.fileUrl, "_blank")
                                  }
                                  className="flex items-center gap-1 flex-shrink-0"
                                >
                                  <Eye className="w-4 h-4" />
                                  <span className="hidden sm:inline">View</span>
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                  </div>
                )}
              </div>
            )}

            {/* Employment Information */}
            {loan.employment && (
              <div className="bg-white rounded-lg border shadow-sm">
                <button
                  onClick={() => toggleSection("employment")}
                  className="w-full p-4 sm:p-6 flex items-center justify-between hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Briefcase className="w-5 h-5 text-purple-600" />
                    <h2 className="text-lg font-semibold">
                      Employment Information
                    </h2>
                  </div>
                  {expandedSections.employment ? (
                    <ChevronUp className="w-5 h-5 text-gray-400" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-400" />
                  )}
                </button>
                {expandedSections.employment && (
                  <div className="px-4 sm:px-6 pb-4 sm:pb-6 border-t">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                      {loan.employment.officeName && (
                        <div>
                          <p className="text-sm text-gray-600">Office Name</p>
                          <p className="font-medium">
                            {loan.employment.officeName}
                          </p>
                        </div>
                      )}
                      <div>
                        <p className="text-sm text-gray-600">
                          Employer / Business Name
                        </p>
                        <p className="font-medium">
                          {loan.employment.employerName}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Position / Role</p>
                        <p className="font-medium">
                          {loan.employment.positionInOffice}
                        </p>
                      </div>
                      {loan.employment.officeContact && (
                        <div>
                          <p className="text-sm text-gray-600">
                            Office Contact
                          </p>
                          <p className="font-medium">
                            {loan.employment.officeContact}
                          </p>
                        </div>
                      )}
                      {loan.employment.officeAddress && (
                        <div className="md:col-span-2">
                          <p className="text-sm text-gray-600">
                            Office Address
                          </p>
                          <p className="font-medium">
                            {loan.employment.officeAddress}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Employment Letter Files */}
                    {filesByType.employment_letter &&
                      filesByType.employment_letter.length > 0 && (
                        <div className="mt-4 pt-4 border-t">
                          <p className="text-sm font-medium text-gray-700 mb-3">
                            Employment Letter
                          </p>
                          <div className="space-y-2">
                            {filesByType.employment_letter.map((file) => (
                              <div
                                key={file.id}
                                className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <FileText className="w-4 h-4 text-gray-500 flex-shrink-0" />
                                  <div className="min-w-0">
                                    <p className="font-medium capitalize truncate">
                                      {file.fileName || "Employment Letter"}
                                    </p>
                                    <p className="text-xs text-gray-500 truncate">
                                      Uploaded {formatDate(file.createdAt)}
                                    </p>
                                  </div>
                                </div>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    window.open(file.fileUrl, "_blank")
                                  }
                                  className="flex items-center gap-1 flex-shrink-0"
                                >
                                  <Eye className="w-4 h-4" />
                                  <span className="hidden sm:inline">View</span>
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                  </div>
                )}
              </div>
            )}

            {/* Guarantor Information */}
            {loan.guarantor && (
              <div className="bg-white rounded-lg border shadow-sm">
                <button
                  onClick={() => toggleSection("guarantor")}
                  className="w-full p-4 sm:p-6 flex items-center justify-between hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Shield className="w-5 h-5 text-orange-600" />
                    <h2 className="text-lg font-semibold">
                      Guarantor Information
                    </h2>
                  </div>
                  {expandedSections.guarantor ? (
                    <ChevronUp className="w-5 h-5 text-gray-400" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-400" />
                  )}
                </button>
                {expandedSections.guarantor && (
                  <div className="px-4 sm:px-6 pb-4 sm:pb-6 border-t">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                      <div>
                        <p className="text-sm text-gray-600">Name</p>
                        <p className="font-medium">{loan.guarantor.name}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Phone Number</p>
                        <p className="font-medium">
                          {loan.guarantor.phoneNumber}
                        </p>
                      </div>
                      {loan.guarantor.email && (
                        <div>
                          <p className="text-sm text-gray-600">Email</p>
                          <p className="font-medium break-all">
                            {loan.guarantor.email}
                          </p>
                        </div>
                      )}
                      {loan.guarantor.homeAddress && (
                        <div>
                          <p className="text-sm text-gray-600">Home Address</p>
                          <p className="font-medium">
                            {loan.guarantor.homeAddress}
                          </p>
                        </div>
                      )}
                      {loan.guarantor.officeAddress && (
                        <div className="md:col-span-2">
                          <p className="text-sm text-gray-600">
                            Office Address
                          </p>
                          <p className="font-medium">
                            {loan.guarantor.officeAddress}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Guarantor Form Files */}
                    {filesByType.guarantor_form &&
                      filesByType.guarantor_form.length > 0 && (
                        <div className="mt-4 pt-4 border-t">
                          <p className="text-sm font-medium text-gray-700 mb-3">
                            Guarantor Form
                          </p>
                          <div className="space-y-2">
                            {filesByType.guarantor_form.map((file) => (
                              <div
                                key={file.id}
                                className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <FileText className="w-4 h-4 text-gray-500 flex-shrink-0" />
                                  <div className="min-w-0">
                                    <p className="font-medium capitalize truncate">
                                      {file.fileName || "Guarantor Form"}
                                    </p>
                                    <p className="text-xs text-gray-500 truncate">
                                      Uploaded {formatDate(file.createdAt)}
                                    </p>
                                  </div>
                                </div>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    window.open(file.fileUrl, "_blank")
                                  }
                                  className="flex items-center gap-1 flex-shrink-0"
                                >
                                  <Eye className="w-4 h-4" />
                                  <span className="hidden sm:inline">View</span>
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                  </div>
                )}
              </div>
            )}

            {/* Landlord Information */}
            {loan.landlord && (
              <div className="bg-white rounded-lg border shadow-sm">
                <button
                  onClick={() => toggleSection("landlord")}
                  className="w-full p-4 sm:p-6 flex items-center justify-between hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Home className="w-5 h-5 text-red-600" />
                    <h2 className="text-lg font-semibold">
                      Landlord Information
                    </h2>
                  </div>
                  {expandedSections.landlord ? (
                    <ChevronUp className="w-5 h-5 text-gray-400" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-400" />
                  )}
                </button>
                {expandedSections.landlord && (
                  <div className="px-4 sm:px-6 pb-4 sm:pb-6 border-t">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                      <div>
                        <p className="text-sm text-gray-600">Name</p>
                        <p className="font-medium">{loan.landlord.name}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Phone Number</p>
                        <p className="font-medium">
                          {loan.landlord.phoneNumber}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Bank Name</p>
                        <p className="font-medium">{loan.landlord.bankName}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Account Number</p>
                        <p className="font-medium font-mono">
                          {loan.landlord.accountNumber}
                        </p>
                      </div>
                      <div className="md:col-span-2">
                        <p className="text-sm text-gray-600">Address</p>
                        <p className="font-medium">{loan.landlord.address}</p>
                      </div>
                    </div>

                    {/* Tenancy Agreement Files */}
                    {filesByType.tenancy_agreement &&
                      filesByType.tenancy_agreement.length > 0 && (
                        <div className="mt-4 pt-4 border-t">
                          <p className="text-sm font-medium text-gray-700 mb-3">
                            Tenancy Agreement
                          </p>
                          <div className="space-y-2">
                            {filesByType.tenancy_agreement.map((file) => (
                              <div
                                key={file.id}
                                className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <FileText className="w-4 h-4 text-gray-500 flex-shrink-0" />
                                  <div className="min-w-0">
                                    <p className="font-medium capitalize truncate">
                                      {file.fileName || "Tenancy Agreement"}
                                    </p>
                                    <p className="text-xs text-gray-500 truncate">
                                      Uploaded {formatDate(file.createdAt)}
                                    </p>
                                  </div>
                                </div>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    window.open(file.fileUrl, "_blank")
                                  }
                                  className="flex items-center gap-1 flex-shrink-0"
                                >
                                  <Eye className="w-4 h-4" />
                                  <span className="hidden sm:inline">View</span>
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                  </div>
                )}
              </div>
            )}

            {/* Other Information */}
            {hasOtherInformationSection && (
              <div className="bg-white rounded-lg border shadow-sm">
                <button
                  onClick={() => toggleSection("other")}
                  className="w-full p-4 sm:p-6 flex items-center justify-between hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-indigo-600" />
                    <h2 className="text-lg font-semibold">Other Information</h2>
                  </div>
                  {expandedSections.other ? (
                    <ChevronUp className="w-5 h-5 text-gray-400" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-400" />
                  )}
                </button>
                {expandedSections.other && (
                  <div className="px-4 sm:px-6 pb-4 sm:pb-6 border-t">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                      {loan.loanRequest?.reasonForLoanRequest && (
                        <div className="md:col-span-2">
                          <p className="text-sm text-gray-600">
                            Reason for Loan Request
                          </p>
                          <p className="font-medium">
                            {loan.loanRequest?.reasonForLoanRequest}
                          </p>
                        </div>
                      )}
                      {loan.loanRequest?.noOfRooms && (
                        <div>
                          <p className="text-sm text-gray-600">Number of Rooms</p>
                          <p className="font-medium">
                            {loan.loanRequest?.noOfRooms}
                          </p>
                        </div>
                      )}
                      {loan.loanRequest?.noOfYears && (
                        <div>
                          <p className="text-sm text-gray-600">Number of Years</p>
                          <p className="font-medium">
                            {loan.loanRequest?.noOfYears}
                          </p>
                        </div>
                      )}
                    </div>

                    {otherFiles.length > 0 && (
                      <div className="mt-4 pt-4 border-t">
                        <p className="text-sm font-medium text-gray-700 mb-3">
                          Supporting Documents
                        </p>
                        <div className="space-y-2">
                          {otherFiles.map((file) => (
                            <div
                              key={file.id}
                              className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <FileText className="w-4 h-4 text-gray-500 flex-shrink-0" />
                                <div className="min-w-0">
                                  <p className="font-medium capitalize truncate">
                                    {file.fileName || formatLoanFileType(file.fileType)}
                                  </p>
                                  <p className="text-xs text-gray-500 truncate">
                                    Uploaded {formatDate(file.createdAt)}
                                  </p>
                                </div>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => window.open(file.fileUrl, "_blank")}
                                className="flex items-center gap-1 flex-shrink-0"
                              >
                                <Eye className="w-4 h-4" />
                                <span className="hidden sm:inline">View</span>
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
            {/* Repayment Progress & History (for disbursed, overdue, or completed loans) */}
            {(loanStatus === "disbursed" ||
              loanStatus === "overdue" ||
              loanStatus === "completed" ||
              (loan.repayments && loan.repayments.length > 0)) &&
              (() => {
                const principal = Number(loan.loanAmount) || 0;
                const rate = loan.interestRate || 10;
                const interest = (principal * rate) / 100;
                const totalPayable = principal + interest;
                const successfulRepayments = (loan.repayments || []).filter(
                  (r) => r.repaymentStatus === "SUCCESS"
                );
                const totalRepaid = successfulRepayments.reduce(
                  (sum, r) => sum + Number(r.repaymentAmount),
                  0
                );
                const remainingBalance =
                  loanStatus === "completed"
                    ? 0
                    : Math.max(0, totalPayable - totalRepaid);

                return (
                  <div className="bg-white rounded-lg border shadow-sm p-4 sm:p-6">
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <div className="flex items-center gap-2">
                        <CreditCard className="w-5 h-5 text-emerald-600" />
                        <h2 className="text-lg font-semibold">
                          Repayment Progress & History
                        </h2>
                      </div>
                      <Badge
                        variant={
                          remainingBalance <= 0 ? "default" : "secondary"
                        }
                      >
                        {remainingBalance <= 0
                          ? "Fully Repaid"
                          : `${successfulRepayments.length} payment(s)`}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
                      <div className="p-3.5 bg-gray-50 rounded-lg border">
                        <p className="text-xs text-gray-500 mb-1">
                          Total Payable (Principal + {rate}%)
                        </p>
                        <p className="text-base font-bold text-gray-900">
                          {formatPrice(totalPayable)}
                        </p>
                      </div>
                      <div className="p-3.5 bg-emerald-50/70 rounded-lg border border-emerald-100">
                        <p className="text-xs text-emerald-700 mb-1">
                          Total Amount Repaid
                        </p>
                        <p className="text-base font-bold text-emerald-700">
                          {formatPrice(totalRepaid)}
                        </p>
                      </div>
                      <div className="p-3.5 bg-amber-50/70 rounded-lg border border-amber-100">
                        <p className="text-xs text-amber-800 mb-1">
                          Outstanding Balance
                        </p>
                        <p className="text-base font-bold text-amber-800">
                          {formatPrice(remainingBalance)}
                        </p>
                      </div>
                    </div>

                    {loan.repayments && loan.repayments.length > 0 ? (
                      <div className="space-y-2.5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                          Repayment Transactions
                        </p>
                        {loan.repayments.map((repayment) => (
                          <div
                            key={repayment.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-lg border bg-gray-50/60 text-sm"
                          >
                            <div>
                              <p className="font-semibold text-gray-900">
                                {formatPrice(Number(repayment.repaymentAmount))}{" "}
                                <span className="text-xs font-normal text-gray-500">
                                  ({repayment.repaymentType})
                                </span>
                              </p>
                              <p className="text-xs text-gray-500">
                                Ref: {repayment.paymentReference} •{" "}
                                {formatDate(
                                  repayment.repaymentDate || repayment.createdAt
                                )}
                              </p>
                            </div>
                            <Badge
                              variant={
                                repayment.repaymentStatus === "SUCCESS"
                                  ? "default"
                                  : "secondary"
                              }
                            >
                              {repayment.repaymentStatus}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-500">
                        No repayments have been recorded for this loan yet.
                      </p>
                    )}
                  </div>
                );
              })()}
          </div>

          {/* Sidebar */}
          <div className="xl:col-span-1 space-y-6">
            {/* Quick Actions */}
            {(loanStatus === "pending" || loanStatus === "approved") && (
              <div className="bg-white rounded-lg border shadow-sm p-4 sm:p-6">
                <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
                <div className="space-y-3">
                  {loanStatus === "pending" && (
                    <>
                      <CustomButton
                        className="w-full flex items-center gap-2 justify-center"
                        onClick={handleApproveLoan}
                        disabled={isApproving || isRejecting || isDisbursing}
                      >
                        {isApproving ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                            Processing...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="w-4 h-4" />
                            Approve Loan
                          </>
                        )}
                      </CustomButton>

                      <div>
                        {!showRejectDialog ? (
                          <CustomButton
                            variant="destructive"
                            className="w-full flex items-center gap-2 justify-center"
                            onClick={() => setShowRejectDialog(true)}
                            disabled={
                              isApproving || isRejecting || isDisbursing
                            }
                          >
                            <XCircle className="w-4 h-4" />
                            Reject Loan
                          </CustomButton>
                        ) : (
                          <div className="space-y-3 p-4 border rounded-lg bg-gray-50">
                            <h4 className="font-medium">
                              Reject Loan Application
                            </h4>
                            <p className="text-sm text-gray-600">
                              Please provide a reason for rejecting this loan
                              application. This will be sent to the applicant.
                            </p>
                            <textarea
                              placeholder="Enter reason for rejection..."
                              value={rejectionReason}
                              onChange={(e) =>
                                setRejectionReason(e.target.value)
                              }
                              className="w-full p-3 border rounded-md resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                              rows={3}
                            />
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                onClick={() => {
                                  setShowRejectDialog(false);
                                  setRejectionReason("");
                                }}
                                className="flex-1"
                                disabled={isRejecting}
                              >
                                Cancel
                              </Button>
                              <CustomButton
                                variant="destructive"
                                onClick={handleRejectLoan}
                                disabled={
                                  !rejectionReason.trim() || isRejecting
                                }
                                className="flex-1 flex items-center gap-2 justify-center"
                              >
                                {isRejecting ? (
                                  <>
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                    Rejecting...
                                  </>
                                ) : (
                                  <>
                                    <XCircle className="w-4 h-4" />
                                    Reject Loan
                                  </>
                                )}
                              </CustomButton>
                            </div>
                          </div>
                        )}
                      </div>
                    </>
                  )}

                  {loanStatus === "approved" && (
                    <div>
                      {!showDisburseDialog ? (
                        <CustomButton
                          className="w-full flex items-center gap-2 justify-center bg-green-600 hover:bg-green-700"
                          onClick={() => setShowDisburseDialog(true)}
                          disabled={isDisbursing}
                        >
                          <DollarSign className="w-4 h-4" />
                          Disburse Loan
                        </CustomButton>
                      ) : (
                        <div className="space-y-3 p-4 border rounded-lg bg-gray-50">
                          <h4 className="font-medium text-sm text-gray-900">
                            Confirm Loan Disbursement
                          </h4>
                          <p className="text-xs text-gray-600">
                            Disburse{" "}
                            <span className="font-semibold text-gray-900">
                              {formatPrice(Number(loan.loanAmount))}
                            </span>{" "}
                            to{" "}
                            {disbursementTarget === "applicant"
                              ? "the applicant's account"
                              : "the landlord's account"}
                            .
                          </p>
                          {disbursementTarget === "applicant" && loan.bank && (
                            <div className="p-2.5 rounded-md bg-white border border-gray-200 text-xs space-y-0.5">
                              <p className="font-semibold text-gray-900">
                                {loan.bank.bankName}
                              </p>
                              <p className="font-mono text-gray-700">
                                {loan.bank.salaryAccountNumber}
                              </p>
                            </div>
                          )}
                          {disbursementTarget === "landlord" &&
                            loan.landlord && (
                              <div className="p-2.5 rounded-md bg-white border border-gray-200 text-xs space-y-0.5">
                                <p className="font-semibold text-gray-900">
                                  {loan.landlord.name} •{" "}
                                  {loan.landlord.bankName}
                                </p>
                                <p className="font-mono text-gray-700">
                                  {loan.landlord.accountNumber}
                                </p>
                              </div>
                            )}
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                              Disbursement Method
                            </label>
                            <select
                              value={disbursementMethod}
                              onChange={(e) =>
                                setDisbursementMethod(e.target.value)
                              }
                              className="w-full h-9 px-2.5 text-sm bg-white border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20"
                            >
                              <option value="bank_transfer">
                                Bank Transfer
                              </option>
                              <option value="wallet">Wallet</option>
                              <option value="cash">Cash</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-gray-700 mb-1">
                              Transfer Reference / Notes (Optional)
                            </label>
                            <textarea
                              placeholder="e.g. NIP Session ID or bank transfer receipt reference..."
                              value={disbursementDetails}
                              onChange={(e) =>
                                setDisbursementDetails(e.target.value)
                              }
                              className="w-full p-2.5 text-sm bg-white border border-gray-300 rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-primary/20"
                              rows={2}
                            />
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              onClick={() => setShowDisburseDialog(false)}
                              className="flex-1"
                              disabled={isDisbursing}
                            >
                              Cancel
                            </Button>
                            <CustomButton
                              className="flex-1 flex items-center gap-1.5 justify-center bg-green-600 hover:bg-green-700"
                              onClick={handleDisburseLoan}
                              disabled={isDisbursing}
                            >
                              {isDisbursing ? (
                                <>
                                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                  Disbursing...
                                </>
                              ) : (
                                <>
                                  <DollarSign className="w-4 h-4" />
                                  Confirm
                                </>
                              )}
                            </CustomButton>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Status-based Action Results */}
            {(loanStatus === "approved" ||
              loanStatus === "rejected" ||
              loanStatus === "disbursed") && (
              <div
                className={`bg-white rounded-lg border shadow-sm p-4 sm:p-6 ${
                  loanStatus === "approved"
                    ? "border-green-200"
                    : loanStatus === "disbursed"
                    ? "border-blue-200"
                    : "border-red-200"
                }`}
              >
                <div className="flex items-center gap-2 mb-3">
                  {loanStatus === "approved" ? (
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  ) : loanStatus === "disbursed" ? (
                    <DollarSign className="w-5 h-5 text-blue-600" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-600" />
                  )}
                  <h3
                    className={`text-lg font-semibold ${
                      loanStatus === "approved"
                        ? "text-green-800"
                        : loanStatus === "disbursed"
                        ? "text-blue-800"
                        : "text-red-800"
                    }`}
                  >
                    Loan{" "}
                    {loanStatus === "approved"
                      ? "Approved"
                      : loanStatus === "disbursed"
                      ? "Disbursed"
                      : "Rejected"}
                  </h3>
                </div>
                <p className="text-sm text-gray-600 mb-4">
                  {loanStatus === "approved"
                    ? "This loan application has been approved and the applicant has been notified. You can now disburse the loan."
                    : loanStatus === "disbursed"
                    ? "This loan has been successfully disbursed to the applicant. The transaction has been completed and the applicant has been notified."
                    : "This loan application has been rejected and the applicant has been notified with the rejection reason."}
                </p>
                {loanStatus === "approved" && (
                  <div className="p-3 bg-blue-50 rounded-md">
                    <p className="text-sm text-blue-800">
                      <strong>Next Steps:</strong> Click the &quot;Disburse
                      Loan&quot; button above to complete the loan process and
                      transfer funds to the applicant.
                    </p>
                  </div>
                )}
                {loanStatus === "disbursed" && (
                  <div className="p-3 bg-green-50 rounded-md">
                    <p className="text-sm text-green-800">
                      <strong>Completed:</strong> The loan amount of{" "}
                      {formatPrice(Number(loan.loanAmount))} has been
                      successfully disbursed. The loan process is now complete.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Application Status Timeline */}
            <div className="bg-white rounded-lg border shadow-sm p-4 sm:p-6">
              <h3 className="text-lg font-semibold mb-4">
                Application Timeline
              </h3>
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <div>
                    <p className="font-medium">Application Submitted</p>
                    <p className="text-sm text-gray-600">
                      {formatDate(loan.createdAt)}
                    </p>
                  </div>
                </div>

                <Separator />

                <div className="flex items-center gap-3">
                  <div
                    className={`w-2 h-2 rounded-full ${
                      loanStatus === "pending"
                        ? "bg-yellow-500"
                        : loanStatus === "approved" ||
                          loanStatus === "disbursed"
                        ? "bg-green-500"
                        : "bg-red-500"
                    }`}
                  ></div>
                  <div>
                    <p className="font-medium">
                      {loanStatus === "pending"
                        ? "Under Review"
                        : loanStatus === "approved"
                        ? "Approved"
                        : loanStatus === "rejected"
                        ? "Rejected"
                        : "Approved"}
                    </p>
                    <p className="text-sm text-gray-600">
                      {loanStatus === "pending"
                        ? "Awaiting admin review"
                        : formatDate(loan.updatedAt)}
                    </p>
                  </div>
                </div>

                {(loanStatus === "approved" || loanStatus === "disbursed") && (
                  <>
                    <Separator />
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-2 h-2 rounded-full ${
                          loanStatus === "disbursed"
                            ? "bg-blue-500"
                            : "bg-gray-300"
                        }`}
                      ></div>
                      <div>
                        <p
                          className={`font-medium ${
                            loanStatus === "disbursed"
                              ? "text-gray-900"
                              : "text-gray-500"
                          }`}
                        >
                          Disbursement
                        </p>
                        <p className="text-sm text-gray-600">
                          {loanStatus === "disbursed"
                            ? formatDate(loan.updatedAt)
                            : "Pending"}
                        </p>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Application Summary */}
            <div className="bg-white rounded-lg border shadow-sm p-4 sm:p-6">
              <h3 className="text-lg font-semibold mb-4">
                Application Summary
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Status</span>
                  <Status status={getLoanStatusColor(loanStatus)} />
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">
                    Profile Complete
                  </span>
                  <Badge
                    variant={
                      loan.user?.hasCompletedProfile ? "default" : "secondary"
                    }
                  >
                    {loan.user?.hasCompletedProfile ? "Yes" : "No"}
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Form Complete</span>
                  <Badge
                    variant={loan.hasCompletedForm ? "default" : "secondary"}
                  >
                    {loan.hasCompletedForm ? "Yes" : "No"}
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Documents</span>
                  <Badge
                    variant={
                      applicationFiles.length > 0 ? "default" : "secondary"
                    }
                  >
                    {applicationFiles.length} files
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Bank Info</span>
                  <Badge variant={loan.bank ? "default" : "secondary"}>
                    {loan.bank ? "Complete" : "Missing"}
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Employment Info</span>
                  <Badge variant={loan.employment ? "default" : "secondary"}>
                    {loan.employment ? "Complete" : "Missing"}
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Guarantor Info</span>
                  <Badge variant={loan.guarantor ? "default" : "secondary"}>
                    {loan.guarantor ? "Complete" : "Missing"}
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Landlord Info</span>
                  <Badge variant={loan.landlord ? "default" : "secondary"}>
                    {loan.landlord
                      ? "Complete"
                      : disbursementTarget === "applicant"
                      ? "Not required"
                      : "Missing"}
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoanDetail;
