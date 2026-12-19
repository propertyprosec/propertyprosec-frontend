"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { PROFILE_ROUTE } from "@/constants/routes";
import { ACCEPTED_IMAGE_TYPES } from "@/constants/files";
import { isFileSizeGreaterThan } from "@/lib/files";
import { showToaster } from "@/lib/general";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import Avatar from "../profiles/Avatar";

interface AccountSettingsHeaderProps {
  title?: string;
  description: string;
  userId?: string;
}

export const AccountSettingsHeader: React.FC<AccountSettingsHeaderProps> = ({
  title = "Account Settings",
  description,
  userId,
}) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b border-gray-200">
      <div>
        <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">
          {title}
        </h1>
        <p className="text-sm text-gray-500 mt-1">{description}</p>
      </div>

      {userId && (
        <Button asChild variant="outline" size="sm" className="w-fit shrink-0">
          <Link href={`${PROFILE_ROUTE}/${userId}`}>View Profile</Link>
        </Button>
      )}
    </div>
  );
};

interface SettingsSectionProps {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

export const SettingsSection: React.FC<SettingsSectionProps> = ({
  title,
  description,
  children,
  className,
}) => {
  return (
    <section
      className={cn(
        "grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8",
        className
      )}
    >
      <div className="lg:col-span-4">
        <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
        {description && (
          <p className="text-xs text-gray-500 mt-1 leading-relaxed">
            {description}
          </p>
        )}
      </div>

      <div className="lg:col-span-8 bg-white rounded-lg border border-gray-200 p-5 sm:p-6">
        {children}
      </div>
    </section>
  );
};

interface ProfilePhotoFieldProps {
  fullName?: string;
  userId?: string;
  existingImageUrl?: string;
  files: File[] | undefined;
  setFiles: React.Dispatch<React.SetStateAction<File[] | undefined>>;
}

export const ProfilePhotoField: React.FC<ProfilePhotoFieldProps> = ({
  fullName = "",
  userId,
  existingImageUrl,
  files,
  setFiles,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const selectedFile = files?.[0];

  useEffect(() => {
    if (selectedFile) {
      const objectUrl = URL.createObjectURL(selectedFile);
      setPreviewUrl(objectUrl);
      return () => {
        URL.revokeObjectURL(objectUrl);
      };
    }
    setPreviewUrl(null);
  }, [selectedFile]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0];
    if (!picked) return;

    if (isFileSizeGreaterThan(picked, 5)) {
      showToaster("Profile photo must be 5MB or smaller", "destructive");
      event.target.value = "";
      return;
    }

    setFiles([picked]);
    event.target.value = "";
  };

  const displaySrc = previewUrl || existingImageUrl;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 mb-5 border-b border-gray-100">
      <Avatar
        imageSrc={displaySrc}
        name={fullName || "User"}
        size="xl"
        userId={userId}
        className="shrink-0 border border-gray-200"
      />

      <div className="space-y-1.5 min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => inputRef.current?.click()}
          >
            {displaySrc ? "Change photo" : "Upload photo"}
          </Button>

          {selectedFile && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setFiles(undefined)}
              className="text-gray-500 hover:text-gray-800"
            >
              Reset
            </Button>
          )}
        </div>

        <p className="text-xs text-gray-500 truncate">
          {selectedFile
            ? `Selected: ${selectedFile.name} (click Save changes to apply)`
            : "JPG, PNG or WebP. Max size 5MB."}
        </p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES.join(",")}
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
};
