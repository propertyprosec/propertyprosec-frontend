"use client";

import React from "react";
import Link from "next/link";
import LoanInfoForm from "../forms/loan/LoanInfo";
import LoanSteps from "./LoanSteps";
import { ChevronLeft } from "lucide-react";
import { useQueryString } from "@/hooks/useQueryString";
import LoanBankInfo from "../forms/loan/LoanBankInfo";
import OfficeInfoForm from "../forms/loan/OfficeInfo";
import OtherInfoForm from "../forms/loan/OtherInfo";
import LandlordInfoForm from "../forms/loan/LandlordInfo";
import GuarantorInfoForm from "../forms/loan/GuarantorInfo";
import { ICountry } from "@/interface/location";
import { useLoanRequestStore, IFormStep } from "@/store/state/loanStore";

enum LoanStepsEnum {
  LoanInfo = "1",
  BankInfo = "2",
  OfficeInfo = "3",
  OtherInfo = "4",
  LandlordInfo = "5",
  GuarantorInfo = "6",
}

interface Props {
  token: string;
  countries: ICountry[];
}

const LoanFormWrapper = (props: Props) => {
  const { getQueryParam, setQueryParam } = useQueryString();
  const {
    currentStep,
    completedSteps,
    visitedSteps,
    setCurrentStep,
    addVisitedStep,
    addCompletedStep,
  } = useLoanRequestStore();

  const urlStep = getQueryParam("step");

  React.useEffect(() => {
    // Redirect to saved step if no step in URL
    if (!urlStep && currentStep) {
      setQueryParam("step", currentStep);
    }
  }, [urlStep, currentStep, setQueryParam]);

  React.useEffect(() => {
    if (urlStep) {
      setCurrentStep(urlStep as IFormStep);
      addVisitedStep(parseInt(urlStep));
    }
  }, [urlStep, setCurrentStep, addVisitedStep]);

  const formStep = () => {
    const step = getQueryParam("step");
    const stepNumber = parseInt(step || "1");
    const previousStepsCompleted = Array.from(
      { length: stepNumber - 1 },
      (_, i) => i + 1
    ).every((prevStep) => completedSteps.includes(prevStep));

    const renderForm = (Component: React.ComponentType<any>) => {
      return <Component {...props} disabled={!previousStepsCompleted} />;
    };

    switch (step) {
      case LoanStepsEnum.LoanInfo:
        return <LoanInfoForm countries={props.countries} />;
      case LoanStepsEnum.BankInfo:
        return renderForm(LoanBankInfo);
      case LoanStepsEnum.OfficeInfo:
        return renderForm(OfficeInfoForm);
      case LoanStepsEnum.OtherInfo:
        return renderForm(OtherInfoForm);
      case LoanStepsEnum.LandlordInfo:
        return renderForm(LandlordInfoForm);
      case LoanStepsEnum.GuarantorInfo:
        return renderForm(GuarantorInfoForm);
      default:
        return <LoanInfoForm countries={props.countries} />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 sm:px-6 rounded-xl border border-gray-200 shadow-sm">
        <div>
          <Link
            href="/loans"
            className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 hover:text-gray-900 mb-1.5 transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Back to Loans</span>
          </Link>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
            Rent Loan Application
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Complete all 6 sections below to submit your rent financing request
          </p>
        </div>
        <span className="text-xs font-semibold text-primary bg-primary/10 px-3 py-1 rounded-full shrink-0 w-fit">
          Step {getQueryParam("step") || "1"} of 6
        </span>
      </div>
      <div>
        <LoanSteps
          completedSteps={completedSteps}
          visitedSteps={visitedSteps}
          currentStep={getQueryParam("step") || "1"}
        />
      </div>
      {formStep()}
    </div>
  );
};

export default LoanFormWrapper;
