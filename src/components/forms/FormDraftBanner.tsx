"use client";

import React from "react";
import { RotateCcw, Save } from "lucide-react";

interface FormDraftBannerProps {
  hasRestoredDraft: boolean;
  lastSavedAt: number | null;
  onDiscard: () => void;
}

export const FormDraftBanner = ({
  hasRestoredDraft,
  lastSavedAt,
  onDiscard,
}: FormDraftBannerProps) => {
  if (!hasRestoredDraft && !lastSavedAt) return null;

  const formattedTime = lastSavedAt
    ? new Date(lastSavedAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900">
      <div className="flex items-center gap-2">
        <Save className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
        <span>
          {hasRestoredDraft
            ? "Saved draft restored — you can continue from where you stopped."
            : "Draft saved automatically."}
          {formattedTime ? ` (Last saved at ${formattedTime})` : ""}
        </span>
      </div>
      <button
        type="button"
        onClick={onDiscard}
        className="inline-flex items-center gap-1 font-semibold text-emerald-800 hover:text-emerald-950 underline underline-offset-2"
      >
        <RotateCcw className="h-3 w-3" />
        <span>Discard draft</span>
      </button>
    </div>
  );
};
