"use client";

import React, { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { ArrowLeft, FileText, Download, Calendar, DollarSign, Clock, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ILoanWithDetails } from "@/interface/loan";
import { formatDate } from "@/lib/date";
import { formatPrice } from "@/lib/payment";
import { getLoanById } from "@/services/loan.service";
import LoanRepayment from "./LoanRepayment";

interface LoanDetailProps {
  loanId: string;
  initialLoan?: ILoanWithDetails | null;
}

const badgeVariant = (status: string) => {
  switch (status.toLowerCase()) {
    case "pending":
      return "secondary";
    case "approved":
      return "default";
    case "rejected":
      return "destructive";
    case "disbursed":
      return "default";
    case "completed":
      return "default";
    default:
      return "secondary";
  }
};

export default function LoanDetail({ loanId, initialLoan = null }: LoanDetailProps) {
  const { data: session } = useSession();
  const router = useRouter();
  const [loan, setLoan] = useState<ILoanWithDetails | null>(initialLoan);
  const [loading, setLoading] = useState(!initialLoan);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialLoan) return;
    const fetchLoan = async () => {
      if (!session?.user?.token) return;
      
      try {
        setLoading(true);
        const response = await getLoanById(loanId, session.user?.token);
        if (response?.success && response.data) {
          setLoan(response.data as ILoanWithDetails);
        } else {
          setError("Loan not found");
        }
      } catch (err) {
        setError("Failed to fetch loan details");
      } finally {
        setLoading(false);
      }
    };

    fetchLoan();
  }, [loanId, session?.user?.token, initialLoan]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-6 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 rounded w-1/4"></div>
            <div className="bg-white rounded-lg p-6 space-y-4">
              <div className="h-6 bg-gray-200 rounded w-1/3"></div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="h-20 bg-gray-200 rounded"></div>
                <div className="h-20 bg-gray-200 rounded"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !loan) {
    return (
      <div className="min-h-screen bg-gray-50 py-6 px-4">
        <div className="max-w-4xl mx-auto">
          <Button
            variant="ghost"
            onClick={() => router.push("/loans")}
            className="mb-6 flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Loans
          </Button>
          <div className="bg-white rounded-lg p-8 text-center">
            <div className="text-gray-500">
              <h3 className="text-lg font-medium mb-2">Loan Not Found</h3>
              <p>{error || "The requested loan could not be found."}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const parsedMeta = (() => {
    if (!loan.meta) return null;
    try {
      return JSON.parse(loan.meta);
    } catch {
      return null;
    }
  })();

  const disbursementTarget: "applicant" | "landlord" =
    parsedMeta?.disbursementTarget ||
    (loan.landlord ? "landlord" : "applicant");

  const allFiles =
    loan.files && loan.files.length > 0
      ? loan.files
      : loan.loanRequest?.files || [];

  return (
    <div className="min-h-screen bg-gray-50 py-6 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            onClick={() => router.push("/loans")}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Loans
          </Button>
          <Badge variant={badgeVariant(loan.loanStatus)} className="text-sm">
            {loan.loanStatus.toUpperCase()}
          </Badge>
        </div>

        {/* Rejection Notice */}
        {loan.loanStatus === "rejected" && parsedMeta?.rejectionReason && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-red-800 mb-1">
              Rejection Reason
            </h3>
            <p className="text-sm text-red-700">{parsedMeta.rejectionReason}</p>
          </div>
        )}

        {/* Disbursement Notice */}
        {parsedMeta?.disbursement && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <h3 className="text-sm font-semibold text-green-800 mb-2">
              Disbursement Information
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm text-green-900">
              <div>
                <span className="text-green-700 block text-xs">Amount Disbursed</span>
                <span className="font-semibold">
                  {formatPrice(Number(parsedMeta.disbursement.disbursementAmount || loan.loanAmount))}
                </span>
              </div>
              <div>
                <span className="text-green-700 block text-xs">Method</span>
                <span className="font-semibold capitalize">
                  {String(parsedMeta.disbursement.disbursementMethod || "bank_transfer").replace("_", " ")}
                </span>
              </div>
              <div>
                <span className="text-green-700 block text-xs">Disbursed At</span>
                <span className="font-semibold">
                  {parsedMeta.disbursement.disbursedAt
                    ? formatDate(parsedMeta.disbursement.disbursedAt)
                    : "-"}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Loan Summary */}
        <div className="bg-white rounded-lg border shadow-sm p-6">
          <div className="flex items-center gap-2 mb-6">
            <DollarSign className="w-5 h-5 text-blue-600" />
            <h1 className="text-2xl font-bold">Loan Details</h1>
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
              <p className="text-lg font-semibold text-green-600">{loan.loanDuration}</p>
            </div>
            <div className="p-4 bg-purple-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">Interest Rate</p>
              <p className="text-lg font-semibold text-purple-600">{loan.interestRate}%</p>
            </div>
            <div className="p-4 bg-orange-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">Application Date</p>
              <p className="text-sm font-medium text-orange-600">{formatDate(loan.createdAt)}</p>
            </div>
          </div>

          {(loan.reasonForFunds || loan.loanRequest?.reasonForLoanRequest) && (
            <div>
              <p className="text-sm text-gray-600 mb-2 font-medium">Reason for Funds</p>
              <div className="p-4 bg-gray-50 rounded-lg border-l-4 border-blue-400">
                <p className="text-gray-700">
                  {loan.reasonForFunds || loan.loanRequest?.reasonForLoanRequest}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Application Timeline */}
        <div className="bg-white rounded-lg border shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <Clock className="w-5 h-5 text-gray-600" />
            <h2 className="text-lg font-semibold">Application Timeline</h2>
          </div>
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
              <div>
                <p className="font-medium">Application Submitted</p>
                <p className="text-sm text-gray-600">{formatDate(loan.createdAt)}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className={`w-2 h-2 rounded-full ${
                loan.loanStatus === "pending" ? "bg-yellow-500" :
                loan.loanStatus === "approved" || loan.loanStatus === "disbursed" || loan.loanStatus === "completed" ? "bg-green-500" :
                "bg-red-500"
              }`}></div>
              <div>
                <p className="font-medium">
                  {loan.loanStatus === "pending" ? "Under Review" :
                   loan.loanStatus === "approved" ? "Approved" :
                   loan.loanStatus === "rejected" ? "Rejected" :
                   loan.loanStatus === "completed" ? "Completed" :
                   "Disbursed"}
                </p>
                <p className="text-sm text-gray-600">
                  {loan.loanStatus === "pending" ? "Awaiting review" : formatDate(loan.updatedAt)}
                </p>
              </div>
            </div>

            {loan.loanStatus === "approved" && (
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 bg-gray-300 rounded-full"></div>
                <div>
                  <p className="font-medium text-gray-500">Disbursement</p>
                  <p className="text-sm text-gray-600">Pending</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Supporting Documents */}
        {allFiles.length > 0 && (
          <div className="bg-white rounded-lg border shadow-sm p-6">
            <div className="flex items-center gap-2 mb-4">
              <FileText className="w-5 h-5 text-indigo-600" />
              <h2 className="text-lg font-semibold">Supporting Documents</h2>
              <Badge variant="outline">{allFiles.length} files</Badge>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {allFiles.map((file) => (
                <div
                  key={file.id}
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <FileText className="w-4 h-4 text-gray-500 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="font-medium capitalize truncate">
                        {file.fileType.replace("_", " ")}
                      </p>
                      <p className="text-sm text-gray-600 truncate">
                        {file.fileName || "Document"}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => window.open(file.fileUrl, "_blank")}
                    className="flex items-center gap-1 flex-shrink-0"
                  >
                    <Download className="w-4 h-4" />
                    <span className="hidden sm:inline">View</span>
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Applicant, Bank, Employment, Landlord & Guarantor Details */}
        <div className="bg-white rounded-lg border shadow-sm p-6 space-y-6">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-gray-600" />
            <h2 className="text-lg font-semibold">Application Information</h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-600">Application ID</p>
              <p className="font-medium font-mono">{loan.id}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Form Status</p>
              <Badge variant={loan.hasCompletedForm ? "default" : "secondary"}>
                {loan.hasCompletedForm ? "Complete" : "Incomplete"}
              </Badge>
            </div>
            {loan.user && (
              <>
                <div>
                  <p className="text-sm text-gray-600">Applicant Name</p>
                  <p className="font-medium">{loan.user.fullName || "-"}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Email & Phone</p>
                  <p className="font-medium">
                    {loan.user.email} {loan.user.phoneNumber ? `• ${loan.user.phoneNumber}` : ""}
                  </p>
                </div>
                {loan.user.homeAddress && (
                  <div className="md:col-span-2">
                    <p className="text-sm text-gray-600">Home Address</p>
                    <p className="font-medium">{loan.user.homeAddress}</p>
                  </div>
                )}
              </>
            )}
            {loan.loanRequest && (
              <>
                <div>
                  <p className="text-sm text-gray-600">Rooms Occupied</p>
                  <p className="font-medium">{loan.loanRequest.noOfRooms || "-"}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Years at Current Residence</p>
                  <p className="font-medium">{loan.loanRequest.noOfYears || "-"}</p>
                </div>
              </>
            )}
            <div>
              <p className="text-sm text-gray-600">Last Updated</p>
              <p className="font-medium">{formatDate(loan.updatedAt)}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Documents</p>
              <p className="font-medium">{allFiles.length} files uploaded</p>
            </div>
          </div>

          {loan.bank && (
            <div className="pt-4 border-t">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-semibold text-gray-800">
                  Bank &amp; Identity Details
                </h3>
                <Badge variant="outline" className="text-xs">
                  {disbursementTarget === "applicant"
                    ? "Disbursement to Your Account"
                    : "Disbursement to Landlord"}
                </Badge>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">Bank Name</p>
                  <p className="font-medium">{loan.bank.bankName}</p>
                </div>
                <div>
                  <p className="text-gray-500">Salary / Disbursement Account</p>
                  <p className="font-medium font-mono">
                    {loan.bank.salaryAccountNumber}
                  </p>
                </div>
                <div>
                  <p className="text-gray-500">Average Monthly Salary</p>
                  <p className="font-medium">
                    {formatPrice(Number(loan.bank.averageSalary))}
                  </p>
                </div>
                {loan.bank.nin && (
                  <div>
                    <p className="text-gray-500">NIN</p>
                    <p className="font-medium font-mono">{loan.bank.nin}</p>
                  </div>
                )}
                {loan.bank.bvn && (
                  <div>
                    <p className="text-gray-500">BVN</p>
                    <p className="font-medium font-mono">{loan.bank.bvn}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {loan.employment && (
            <div className="pt-4 border-t">
              <h3 className="text-sm font-semibold text-gray-800 mb-3">
                Employment Details
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                {loan.employment.officeName && (
                  <div>
                    <p className="text-gray-500">Office Name</p>
                    <p className="font-medium">{loan.employment.officeName}</p>
                  </div>
                )}
                <div>
                  <p className="text-gray-500">Employer / Business Name</p>
                  <p className="font-medium">{loan.employment.employerName}</p>
                </div>
                <div>
                  <p className="text-gray-500">Role / Position</p>
                  <p className="font-medium">
                    {loan.employment.positionInOffice}
                  </p>
                </div>
                {loan.employment.officeContact && (
                  <div>
                    <p className="text-gray-500">Office Contact</p>
                    <p className="font-medium">
                      {loan.employment.officeContact}
                    </p>
                  </div>
                )}
                {loan.employment.officeAddress && (
                  <div className="sm:col-span-2">
                    <p className="text-gray-500">Office Address</p>
                    <p className="font-medium">
                      {loan.employment.officeAddress}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {loan.landlord && (
            <div className="pt-4 border-t">
              <h3 className="text-sm font-semibold text-gray-800 mb-3">Current Landlord Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">Landlord Name</p>
                  <p className="font-medium">{loan.landlord.name}</p>
                </div>
                <div>
                  <p className="text-gray-500">Phone Number</p>
                  <p className="font-medium">{loan.landlord.phoneNumber}</p>
                </div>
                <div>
                  <p className="text-gray-500">Bank Name</p>
                  <p className="font-medium">{loan.landlord.bankName}</p>
                </div>
                <div>
                  <p className="text-gray-500">Account Number</p>
                  <p className="font-medium">{loan.landlord.accountNumber}</p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-gray-500">Address</p>
                  <p className="font-medium">{loan.landlord.address}</p>
                </div>
              </div>
            </div>
          )}

          {loan.guarantor && (
            <div className="pt-4 border-t">
              <h3 className="text-sm font-semibold text-gray-800 mb-3">
                Guarantor Details
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">Guarantor Name</p>
                  <p className="font-medium">{loan.guarantor.name}</p>
                </div>
                <div>
                  <p className="text-gray-500">
                    {loan.guarantor.email ? "Email & Phone" : "Phone Number"}
                  </p>
                  <p className="font-medium">
                    {loan.guarantor.email
                      ? `${loan.guarantor.email} • ${loan.guarantor.phoneNumber}`
                      : loan.guarantor.phoneNumber}
                  </p>
                </div>
                {loan.guarantor.homeAddress && (
                  <div>
                    <p className="text-gray-500">Home Address</p>
                    <p className="font-medium">{loan.guarantor.homeAddress}</p>
                  </div>
                )}
                {loan.guarantor.officeAddress && (
                  <div>
                    <p className="text-gray-500">Office Address</p>
                    <p className="font-medium">
                      {loan.guarantor.officeAddress}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Loan Repayment Section */}
        {(loan.loanStatus === "disbursed" || loan.loanStatus === "overdue" || loan.loanStatus === "completed") && (
          <LoanRepayment loanId={loan.id} loanStatus={loan.loanStatus} />
        )}
      </div>
    </div>
  );
}
