"use client";

import React, { useEffect, useMemo } from "react";
import Link from "next/link";
import { AlertCircle, ChevronLeft, Clock, CheckCircle2 } from "lucide-react";
import LoanInfoForm from "../forms/loan/LoanInfo";
import LoanBankInfo from "../forms/loan/LoanBankInfo";
import OfficeInfoForm from "../forms/loan/OfficeInfo";
import OtherInfoForm from "../forms/loan/OtherInfo";
import LandlordInfoForm from "../forms/loan/LandlordInfo";
import GuarantorInfoForm from "../forms/loan/GuarantorInfo";
import LoanSteps from "./LoanSteps";
import CustomButton from "../buttons/CustomButton";
import { useQueryString } from "@/hooks/useQueryString";
import { ICountry } from "@/interface/location";
import { IOngoingLoanDraftResponse } from "@/interface/loan";
import { useLoanRequestStore, IFormStep } from "@/store/state/loanStore";
import {
  getActiveLoanSteps,
  ILoanWizardStep,
  LOAN_FLOW_CONFIG,
} from "@/constants/loanConfig";
import { formatPrice } from "@/lib/payment";
import { DASHBOARD_LOAN_ROUTE } from "@/constants/routes";

interface Props {
  token: string;
  userId: string;
  countries: ICountry[];
  initialDraftResponse?: IOngoingLoanDraftResponse | null;
}

const LoanFormWrapper = ({
  token,
  userId,
  countries,
  initialDraftResponse = null,
}: Props) => {
  const { getQueryParam, setQueryParam } = useQueryString();
  const {
    completedSteps,
    setCurrentStep,
    addVisitedStep,
    hydrateFromServer,
  } = useLoanRequestStore();

  const activeSteps = useMemo(() => getActiveLoanSteps(), []);

  // Hydrate store from server draft / returning borrower data on mount
  useEffect(() => {
    if (userId) {
      hydrateFromServer(userId, initialDraftResponse ?? null);
    }
  }, [userId, initialDraftResponse, hydrateFromServer]);

  const effectiveCompletedSteps = useMemo(() => {
    if (initialDraftResponse?.draft?.completedSteps?.length) {
      const merged = new Set([
        ...completedSteps,
        ...initialDraftResponse.draft.completedSteps,
      ]);
      return Array.from(merged);
    }
    return completedSteps;
  }, [completedSteps, initialDraftResponse?.draft?.completedSteps]);

  const furthestUnlockedStep = useMemo(() => {
    const firstIncomplete = activeSteps.find(
      (step) => !effectiveCompletedSteps.includes(Number(step.backendStep))
    );
    return firstIncomplete || activeSteps[activeSteps.length - 1];
  }, [activeSteps, effectiveCompletedSteps]);

  const urlStep = getQueryParam("step");

  useEffect(() => {
    const isValidStep = activeSteps.some((step) => step.urlStep === urlStep);
    if (!urlStep || !isValidStep) {
      setQueryParam("step", furthestUnlockedStep.urlStep);
    }
  }, [urlStep, activeSteps, furthestUnlockedStep.urlStep, setQueryParam]);

  const currentWizardStep = useMemo(() => {
    return (
      activeSteps.find((step) => step.urlStep === urlStep) ||
      furthestUnlockedStep
    );
  }, [activeSteps, urlStep, furthestUnlockedStep]);

  const currentIndex = activeSteps.findIndex(
    (step) => step.urlStep === currentWizardStep.urlStep
  );

  useEffect(() => {
    setCurrentStep(currentWizardStep.urlStep as IFormStep);
    addVisitedStep(Number(currentWizardStep.urlStep));
  }, [currentWizardStep.urlStep, setCurrentStep, addVisitedStep]);

  // Eligibility gate: stop early if user already has an active/pending loan
  if (initialDraftResponse?.hasActiveLoan && initialDraftResponse.activeLoan) {
    const activeLoan = initialDraftResponse.activeLoan;
    return (
      <div className="space-y-6">
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <Link
            href={DASHBOARD_LOAN_ROUTE}
            className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-900 mb-3 transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Back to Loans</span>
          </Link>

          <div className="flex flex-col sm:flex-row sm:items-start gap-4 p-5 rounded-xl bg-amber-50 border border-amber-200">
            <div className="p-2.5 rounded-full bg-amber-100 text-amber-700 shrink-0 w-fit">
              <Clock className="w-5 h-5" />
            </div>
            <div className="space-y-2 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold text-gray-900">
                  Existing Loan in Progress
                </h1>
                <span className="text-xs font-semibold uppercase px-2.5 py-0.5 rounded-full bg-amber-200/70 text-amber-900">
                  {activeLoan.loanStatus}
                </span>
              </div>
              <p className="text-sm text-gray-700">
                You currently have a{" "}
                <span className="font-semibold">{activeLoan.loanStatus}</span>{" "}
                loan of{" "}
                <span className="font-semibold">
                  {formatPrice(Number(activeLoan.loanAmount))}
                </span>{" "}
                ({activeLoan.loanDuration}). Please resolve or repay your
                current facility before submitting a new application.
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <CustomButton
                  as="link"
                  href={`${DASHBOARD_LOAN_ROUTE}/${activeLoan.id}`}
                  variant="primary"
                  linkClassName="w-auto px-4 py-2 text-sm"
                >
                  View Current Loan
                </CustomButton>
                <CustomButton
                  as="link"
                  href={DASHBOARD_LOAN_ROUTE}
                  variant="tertiary"
                  linkClassName="w-auto px-4 py-2 text-sm"
                >
                  Back to Loans
                </CustomButton>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const firstMissingPrevStep = activeSteps
    .slice(0, currentIndex)
    .find(
      (prev) => !effectiveCompletedSteps.includes(Number(prev.backendStep))
    );
  const previousStepsCompleted = !firstMissingPrevStep;

  const handleNextStep = () => {
    if (currentIndex < activeSteps.length - 1) {
      setQueryParam("step", activeSteps[currentIndex + 1].urlStep);
    }
  };

  const handlePrevStep = () => {
    if (currentIndex > 0) {
      setQueryParam("step", activeSteps[currentIndex - 1].urlStep);
    }
  };

  const handleGoToBackendStep = (
    backendStep: ILoanWizardStep["backendStep"]
  ) => {
    const target = activeSteps.find((s) => s.backendStep === backendStep);
    if (target) {
      setQueryParam("step", target.urlStep);
    }
  };

  const stepCommonProps = {
    token,
    disabled: !previousStepsCompleted,
    onNextStep: handleNextStep,
    onPrevStep: handlePrevStep,
    onGoToBackendStep: handleGoToBackendStep,
    isFirstStep: currentIndex === 0,
    isLastStep: currentIndex === activeSteps.length - 1,
  };

  const renderFormStep = () => {
    switch (currentWizardStep.backendStep) {
      case "1":
        return <LoanInfoForm countries={countries} {...stepCommonProps} />;
      case "2":
        return <LoanBankInfo {...stepCommonProps} />;
      case "3":
        return <OfficeInfoForm {...stepCommonProps} />;
      case "4":
        return <OtherInfoForm {...stepCommonProps} />;
      case "5":
        return <LandlordInfoForm {...stepCommonProps} />;
      case "6":
        return <GuarantorInfoForm {...stepCommonProps} />;
      default:
        return <LoanInfoForm countries={countries} {...stepCommonProps} />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 sm:px-6 rounded-xl border border-gray-200 shadow-sm">
        <div>
          <Link
            href={DASHBOARD_LOAN_ROUTE}
            className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-900 mb-1.5 transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Back to Loans</span>
          </Link>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
            {LOAN_FLOW_CONFIG.disbursementTarget === "applicant"
              ? "Quick Loan Application"
              : "Rent Loan Application"}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            {LOAN_FLOW_CONFIG.simplifiedMode
              ? `Complete ${activeSteps.length} quick steps below — your progress is saved after each step`
              : `Complete all ${activeSteps.length} sections below to submit your rent financing request`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {initialDraftResponse?.draft && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Draft Restored
            </span>
          )}
          <span className="text-xs font-semibold text-primary bg-primary/10 px-3 py-1 rounded-full w-fit">
            Step {currentIndex + 1} of {activeSteps.length}
          </span>
        </div>
      </div>

      <LoanSteps
        steps={activeSteps}
        completedBackendSteps={effectiveCompletedSteps}
        currentUrlStep={currentWizardStep.urlStep}
        onStepSelect={(step) => setQueryParam("step", step.urlStep)}
      />

      {firstMissingPrevStep && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-900">
                Complete Step {firstMissingPrevStep.urlStep} first
              </p>
              <p className="text-xs text-amber-800">
                Please finish &ldquo;{firstMissingPrevStep.title}&rdquo; before
                filling out this section.
              </p>
            </div>
          </div>
          <CustomButton
            type="button"
            variant="primary"
            className="w-auto px-4 py-2 text-xs shrink-0"
            onClick={() => setQueryParam("step", firstMissingPrevStep.urlStep)}
          >
            Go to Step {firstMissingPrevStep.urlStep}
          </CustomButton>
        </div>
      )}

      {renderFormStep()}
    </div>
  );
};

export default LoanFormWrapper;
