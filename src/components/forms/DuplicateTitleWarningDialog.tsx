"use client";

import React from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { extractServerErrorMessage } from "@/lib/general";

export const DUPLICATE_TITLE_ERROR_CODE = "DUPLICATE_TITLE_IN_CATEGORY";

/**
 * Checks whether a submission error represents a duplicate title + category warning.
 */
export function isDuplicateTitleError(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }

  const errObj = error as { code?: unknown; response?: { data?: { code?: unknown } } };
  if (
    errObj.code === DUPLICATE_TITLE_ERROR_CODE ||
    errObj.response?.data?.code === DUPLICATE_TITLE_ERROR_CODE
  ) {
    return true;
  }

  const message = extractServerErrorMessage(error).toLowerCase();
  return (
    message.includes("already created a property with this title in the same category") ||
    message.includes("already created a product with this title in the same category")
  );
}

interface DuplicateTitleWarningDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entityType: "property" | "product";
  message?: string;
  isSubmitting?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Informational warning popup shown when a user uploads a property or product
 * with the same title and category as an existing listing, allowing them to skip
 * the warning and proceed with the upload.
 */
export function DuplicateTitleWarningDialog({
  open,
  onOpenChange,
  entityType,
  message,
  isSubmitting = false,
  onCancel,
  onConfirm,
}: DuplicateTitleWarningDialogProps) {
  const defaultMessage = `You have already created a ${entityType} with this title in the same category.`;

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div className="space-y-1.5 text-left">
              <AlertDialogTitle className="text-base font-semibold text-slate-900">
                Duplicate {entityType === "property" ? "Property" : "Product"} Title
              </AlertDialogTitle>
              <AlertDialogDescription className="text-sm leading-relaxed text-slate-600">
                {message || defaultMessage}{" "}
                You can go back to edit the title or category, or skip this warning and proceed with uploading anyway.
              </AlertDialogDescription>
            </div>
          </div>
        </AlertDialogHeader>
        <AlertDialogFooter className="mt-2">
          <AlertDialogCancel
            disabled={isSubmitting}
            onClick={onCancel}
          >
            Go Back &amp; Edit
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={isSubmitting}
            onClick={(e) => {
              e.preventDefault();
              onConfirm();
            }}
            className="bg-amber-600 text-white hover:bg-amber-700 focus:ring-amber-600"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Uploading...
              </>
            ) : (
              "Skip & Proceed"
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
