import { CircleCheck, Lock } from "lucide-react";
import React from "react";
import { ILoanWizardStep } from "@/constants/loanConfig";
import { cn } from "@/lib/utils";

interface Props {
  steps: ILoanWizardStep[];
  completedBackendSteps?: number[];
  currentUrlStep: string;
  onStepSelect?: (step: ILoanWizardStep) => void;
}

const LoanSteps = ({
  steps,
  completedBackendSteps = [],
  currentUrlStep,
  onStepSelect,
}: Props) => {
  const gridColsClass =
    steps.length <= 3
      ? "grid-cols-3"
      : steps.length === 4
      ? "grid-cols-4"
      : "grid-cols-6";

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm relative w-full px-4 md:px-6 py-5">
      <h2 className="sr-only">Application Steps</h2>

      <ol
        className={cn(
          "grid gap-2 text-xs sm:text-sm font-medium text-gray-500",
          gridColsClass
        )}
      >
        {steps.map((step, i) => {
          const isCompleted = completedBackendSteps.includes(
            Number(step.backendStep)
          );
          const isCurrentStep = currentUrlStep === step.urlStep;
          const previousStepsCompleted = steps
            .slice(0, i)
            .every((prev) =>
              completedBackendSteps.includes(Number(prev.backendStep))
            );
          const isUnlocked =
            isCompleted || isCurrentStep || previousStepsCompleted;

          return (
            <li
              key={step.urlStep}
              className="relative flex flex-col items-center"
            >
              <button
                type="button"
                disabled={!isUnlocked}
                onClick={() => isUnlocked && onStepSelect?.(step)}
                title={
                  isUnlocked
                    ? step.title
                    : "Complete previous steps first"
                }
                className={cn(
                  "flex flex-col items-center transition-opacity focus:outline-none",
                  isUnlocked
                    ? "cursor-pointer hover:opacity-90"
                    : "cursor-not-allowed opacity-45"
                )}
              >
                <div
                  className={cn(
                    "size-7 sm:size-8 rounded-full border flex items-center justify-center text-xs font-semibold mb-2 transition-all",
                    isCompleted
                      ? "bg-primary border-primary text-white"
                      : isCurrentStep
                      ? "border-primary bg-primary/10 text-primary ring-4 ring-primary/10"
                      : "border-gray-300 bg-white text-gray-500"
                  )}
                >
                  {isCompleted ? (
                    <CircleCheck className="w-4 h-4" />
                  ) : !isUnlocked ? (
                    <Lock className="w-3.5 h-3.5" />
                  ) : (
                    <span>{i + 1}</span>
                  )}
                </div>
                <span
                  className={cn(
                    "text-center text-xs hidden sm:block",
                    isCurrentStep
                      ? "text-primary font-semibold"
                      : isCompleted
                      ? "text-gray-800 font-medium"
                      : "text-gray-500"
                  )}
                >
                  {step.title}
                </span>
                <span
                  className={cn(
                    "text-center text-[10px] block sm:hidden",
                    isCurrentStep
                      ? "text-primary font-semibold"
                      : "text-gray-500"
                  )}
                >
                  {step.shortTitle}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

export default LoanSteps;
