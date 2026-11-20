import { CircleCheck } from "lucide-react";
import React from "react";
import { useQueryString } from "@/hooks/useQueryString";
import { cn } from "@/lib/utils";

interface Props {
  completedSteps?: number[];
  visitedSteps?: number[];
  currentStep: string;
}

const LoanSteps = (props: Props) => {
  const { setQueryParam } = useQueryString();
  
  const steps = [
    { title: "Loan Info", step: 1 },
    { title: "Bank Info", step: 2 },
    { title: "Office Info", step: 3 },
    { title: "Other Info", step: 4 },
    { title: "Landlord Info", step: 5 },
    { title: "Guarantor Info", step: 6 },
  ];

  const handleStepClick = (stepNumber: number) => {
    // Allow navigation to any step, but completion status remains unchanged
    setQueryParam("step", stepNumber.toString());
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm relative w-full px-4 md:px-6 py-5">
      <h2 className="sr-only">Application Steps</h2>

      <ol className="grid grid-cols-6 gap-2 text-xs sm:text-sm font-medium text-gray-500">
        {steps.map((step, i) => {
          const isCompleted = props.completedSteps?.includes(step.step);
          const isVisited = props.visitedSteps?.includes(step.step);
          const isCurrentStep = props.currentStep === step.step.toString();
          const previousStepsCompleted = Array.from(
            { length: step.step - 1 },
            (_, idx) => idx + 1
          ).every((prevStep) => props.completedSteps?.includes(prevStep));

          return (
            <li
              key={i + step.title}
              className={cn(
                "relative flex flex-col items-center cursor-pointer transition-opacity hover:opacity-90",
                !previousStepsCompleted && !isVisited && !isCurrentStep
                  ? "opacity-50"
                  : ""
              )}
              onClick={() => handleStepClick(step.step)}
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
                ) : (
                  <span>{step.step}</span>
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
                  isCurrentStep ? "text-primary font-semibold" : "text-gray-500"
                )}
              >
                {step.title.split(" ")?.[0]}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

export default LoanSteps;
