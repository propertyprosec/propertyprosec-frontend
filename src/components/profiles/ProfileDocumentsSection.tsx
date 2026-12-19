"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Download,
  ExternalLink,
  Eye,
  FileImage,
  FileText,
} from "lucide-react";
import { IProfileFileCategory, IProfileFileInterface } from "@/interface/file";
import { IUser } from "@/interface/user";
import { convertBytesToMB } from "@/lib/files";
import { formatDate } from "@/lib/date";
import { isVendorRole } from "@/lib/profileCompletion";
import { PROFILE_SETTING_ROUTE } from "@/constants/routes";
import { cn } from "@/lib/utils";
import CustomModal from "../modal/CustomModal";
import { Button } from "../ui/button";

interface ParsedFileMeta {
  clientName?: string;
  size?: number;
  type?: string;
}

interface DocumentCategoryConfig {
  category: IProfileFileCategory;
  title: string;
  alwaysShow?: boolean;
}

interface ProfileDocumentsSectionProps {
  user: IUser;
  isAdmin: boolean;
  isOwnProfile: boolean;
}

function parseFileMeta(meta?: string): ParsedFileMeta {
  if (!meta) return {};
  try {
    const parsed = JSON.parse(meta);
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

function getFileExtension(fileName: string, url?: string): string {
  const source = fileName || url || "";
  const clean = source.split("?")[0].split("#")[0];
  const parts = clean.split(".");
  if (parts.length > 1) {
    return parts.pop()?.toUpperCase() || "FILE";
  }
  return "FILE";
}

function isImageFile(file: IProfileFileInterface, meta: ParsedFileMeta): boolean {
  if (file.fileType === "image") return true;
  if (meta.type?.startsWith("image/")) return true;
  const ext = getFileExtension(file.fileName, file.fileUrl).toLowerCase();
  return ["jpg", "jpeg", "png", "webp", "gif", "bmp", "svg"].includes(ext);
}

function isPdfFile(file: IProfileFileInterface, meta: ParsedFileMeta): boolean {
  if (meta.type === "application/pdf") return true;
  const ext = getFileExtension(file.fileName, file.fileUrl).toLowerCase();
  return ext === "pdf";
}

function getDisplayName(file: IProfileFileInterface, meta: ParsedFileMeta): string {
  return meta.clientName || file.fileName || "Uploaded Document";
}

function getFileSizeLabel(meta: ParsedFileMeta): string | null {
  if (typeof meta.size === "number" && meta.size > 0) {
    return convertBytesToMB(meta.size);
  }
  return null;
}

const ProfileDocumentsSection: React.FC<ProfileDocumentsSectionProps> = ({
  user,
  isAdmin,
  isOwnProfile,
}) => {
  const [previewFile, setPreviewFile] = useState<IProfileFileInterface | null>(
    null
  );
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>(
    {}
  );

  const files = useMemo(
    () =>
      (user.profileFiles || []).filter(
        (file) => file.fileCategory !== "profile_image"
      ),
    [user.profileFiles]
  );

  const isVendor = isVendorRole(user.role);

  const categories: DocumentCategoryConfig[] = useMemo(() => {
    const base: DocumentCategoryConfig[] = [
      {
        category: "id_card",
        title: "Means of Identification",
        alwaysShow: true,
      },
      {
        category: "approval_agreement",
        title: "Approval Agreement",
        alwaysShow: isVendor,
      },
      {
        category: "power_of_attorney",
        title: "Power of Attorney",
        alwaysShow: isVendor,
      },
      {
        category: "passport",
        title: "Passport Document",
        alwaysShow: false,
      },
      {
        category: "other",
        title: "Other Documents",
        alwaysShow: false,
      },
    ];

    return base.filter(
      (cat) =>
        cat.alwaysShow || files.some((f) => f.fileCategory === cat.category)
    );
  }, [files, isVendor]);

  const handleDownload = (file: IProfileFileInterface) => {
    const meta = parseFileMeta(file.meta);
    const link = document.createElement("a");
    link.href = file.fileUrl;
    link.download = getDisplayName(file, meta);
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const previewMeta = previewFile ? parseFileMeta(previewFile.meta) : {};
  const previewIsImage = previewFile
    ? isImageFile(previewFile, previewMeta)
    : false;
  const previewIsPdf = previewFile
    ? isPdfFile(previewFile, previewMeta)
    : false;

  return (
    <>
      <section className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-4 py-4 md:px-6 flex items-center justify-between gap-3 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base md:text-lg font-semibold text-gray-900">
              {isAdmin ? "KYC & Uploaded Documents" : "Uploaded Documents"}
            </h2>
            <span className="text-xs font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
              {files.length}
            </span>
          </div>

          {isOwnProfile && !isAdmin && (
            <Link
              href={`${PROFILE_SETTING_ROUTE}/${user.id}`}
              className="text-xs sm:text-sm font-medium text-primary hover:underline"
            >
              Manage
            </Link>
          )}
        </div>

        <div className="divide-y divide-gray-100 px-4 md:px-6">
          {categories.map((cat) => {
            const categoryFiles = files.filter(
              (file) => file.fileCategory === cat.category
            );
            const hasFiles = categoryFiles.length > 0;

            return (
              <div key={cat.category} className="py-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-medium text-gray-800">
                    {cat.title}
                  </h3>
                  <span
                    className={cn(
                      "text-xs font-medium",
                      hasFiles ? "text-emerald-700" : "text-gray-400"
                    )}
                  >
                    {hasFiles
                      ? `${categoryFiles.length} uploaded`
                      : "Not uploaded"}
                  </span>
                </div>

                {hasFiles ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {categoryFiles.map((file) => {
                      const meta = parseFileMeta(file.meta);
                      const displayName = getDisplayName(file, meta);
                      const sizeLabel = getFileSizeLabel(meta);
                      const ext = getFileExtension(file.fileName, file.fileUrl);
                      const isImg =
                        isImageFile(file, meta) && !failedThumbIds[file.id];

                      return (
                        <div
                          key={file.id}
                          className="flex items-center justify-between gap-3 rounded-md border border-gray-200 p-2.5 bg-white hover:border-gray-300 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <button
                              type="button"
                              onClick={() => setPreviewFile(file)}
                              className="w-12 h-12 rounded border border-gray-200 bg-gray-50 flex items-center justify-center shrink-0 overflow-hidden"
                              title="Preview document"
                            >
                              {isImg ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={file.fileUrl}
                                  alt={displayName}
                                  onError={() =>
                                    setFailedThumbIds((prev) => ({
                                      ...prev,
                                      [file.id]: true,
                                    }))
                                  }
                                  className="w-full h-full object-cover"
                                />
                              ) : file.fileType === "image" ? (
                                <FileImage className="w-5 h-5 text-gray-500" />
                              ) : (
                                <FileText className="w-5 h-5 text-gray-500" />
                              )}
                            </button>

                            <div className="min-w-0 flex-1">
                              <button
                                type="button"
                                onClick={() => setPreviewFile(file)}
                                title={displayName}
                                className="text-sm font-medium text-gray-900 hover:text-primary hover:underline truncate block max-w-full text-left"
                              >
                                {displayName}
                              </button>
                              <div className="flex items-center gap-1.5 text-xs text-gray-500 mt-0.5 flex-wrap">
                                <span className="uppercase font-medium text-gray-600">
                                  {ext}
                                </span>
                                {sizeLabel && (
                                  <>
                                    <span>•</span>
                                    <span>{sizeLabel}</span>
                                  </>
                                )}
                                {file.createdAt && (
                                  <>
                                    <span>•</span>
                                    <span>
                                      {formatDate(file.createdAt, {
                                        fallback: "",
                                      })}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setPreviewFile(file)}
                              title="Preview"
                              className="h-8 px-2 text-gray-600 hover:text-gray-900"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                window.open(
                                  file.fileUrl,
                                  "_blank",
                                  "noopener,noreferrer"
                                )
                              }
                              title="Open in new tab"
                              className="h-8 px-2 text-gray-600 hover:text-gray-900"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDownload(file)}
                              title="Download"
                              className="h-8 px-2 text-gray-600 hover:text-gray-900"
                            >
                              <Download className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 rounded-md border border-dashed border-gray-200 bg-gray-50 px-3.5 py-2.5 text-xs text-gray-500">
                    <span>No {cat.title.toLowerCase()} uploaded.</span>
                    {isOwnProfile && !isAdmin && (
                      <Link
                        href={`${PROFILE_SETTING_ROUTE}/${user.id}`}
                        className="font-medium text-primary hover:underline shrink-0"
                      >
                        Upload
                      </Link>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Document Preview Modal */}
      <CustomModal
        isShown={Boolean(previewFile)}
        setIsShown={(open) => {
          if (!open) setPreviewFile(null);
        }}
        title={
          previewFile
            ? getDisplayName(previewFile, previewMeta)
            : "Document Preview"
        }
        description={
          previewFile
            ? [
                getFileExtension(previewFile.fileName, previewFile.fileUrl),
                getFileSizeLabel(previewMeta),
                previewFile.createdAt
                  ? `Uploaded ${formatDate(previewFile.createdAt, { fallback: "" })}`
                  : null,
              ]
                .filter(Boolean)
                .join(" • ")
            : undefined
        }
        contentClass="max-w-4xl"
      >
        {previewFile && (
          <div className="space-y-4">
            <div className="rounded-md border border-gray-200 bg-gray-50 overflow-hidden flex items-center justify-center min-h-[300px] max-h-[65vh]">
              {previewIsImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewFile.fileUrl}
                  alt={getDisplayName(previewFile, previewMeta)}
                  className="max-w-full max-h-[65vh] object-contain"
                />
              ) : previewIsPdf ? (
                <iframe
                  src={previewFile.fileUrl}
                  title={getDisplayName(previewFile, previewMeta)}
                  className="w-full h-[65vh] border-0"
                />
              ) : (
                <div className="p-8 text-center space-y-2">
                  <FileText className="w-8 h-8 text-gray-400 mx-auto" />
                  <p className="text-sm font-medium text-gray-800">
                    Preview is not available for this file format.
                  </p>
                  <p className="text-xs text-gray-500">
                    Open it in a new tab or download it to view.
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  window.open(
                    previewFile.fileUrl,
                    "_blank",
                    "noopener,noreferrer"
                  )
                }
                className="gap-1.5"
              >
                <ExternalLink className="w-4 h-4" />
                Open in New Tab
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => handleDownload(previewFile)}
                className="gap-1.5"
              >
                <Download className="w-4 h-4" />
                Download
              </Button>
            </div>
          </div>
        )}
      </CustomModal>
    </>
  );
};

export default ProfileDocumentsSection;
