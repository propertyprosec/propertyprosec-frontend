"use client";

import React, { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { ExternalLink, FileCheck2, UploadCloud } from "lucide-react";
import { ACCEPTED_IMAGE_TYPES } from "@/constants/files";
import { MAX_IMAGE_SIZE_MB } from "@/constants/general";
import { ILoanFile } from "@/interface/loan";
import { isFileSizeGreaterThan } from "@/lib/files";
import { showToaster } from "@/lib/general";
import { cn } from "@/lib/utils";
import UploadedDoc from "./UploadedDoc";
import ErrorMessage from "../misc/ErrorMessage";

interface DocumentUploadProps {
  files: File[] | undefined;
  setFiles: React.Dispatch<React.SetStateAction<File[] | undefined>>;
  existingFiles?: ILoanFile[];
  maxFiles?: number;
  maxSizeMb?: number;
  acceptPdf?: boolean;
  label?: string;
  helperText?: string;
  errorMessage?: string;
  wrapperClassName?: string;
}

const DocumentUpload: React.FC<DocumentUploadProps> = ({
  files,
  setFiles,
  existingFiles = [],
  maxFiles = 3,
  maxSizeMb = MAX_IMAGE_SIZE_MB,
  acceptPdf = true,
  label,
  helperText,
  errorMessage,
  wrapperClassName,
}) => {
  const removeFile = (filename: string) => {
    setFiles((prev) => prev?.filter((item) => item.name !== filename));
  };

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (!acceptedFiles.length) return;

      const oversized = acceptedFiles.filter((file) =>
        isFileSizeGreaterThan(file, maxSizeMb)
      );
      if (oversized.length > 0) {
        showToaster(
          `Some files exceed the ${maxSizeMb} MB size limit and were skipped.`,
          "destructive"
        );
      }

      const validSized = acceptedFiles.filter(
        (file) => !isFileSizeGreaterThan(file, maxSizeMb)
      );
      if (validSized.length === 0) return;

      const existingSelected = files || [];
      const deduplicated = validSized.filter(
        (incoming) =>
          !existingSelected.some(
            (cur) => cur.name === incoming.name && cur.size === incoming.size
          )
      );

      if (deduplicated.length === 0) {
        showToaster("This file has already been selected.", "destructive");
        return;
      }

      if (existingSelected.length + deduplicated.length > maxFiles) {
        showToaster(
          `You can upload a maximum of ${maxFiles} files.`,
          "destructive"
        );
        return;
      }

      setFiles([...existingSelected, ...deduplicated]);
    },
    [files, maxFiles, maxSizeMb, setFiles]
  );

  const acceptConfig: Record<string, string[]> = {
    "image/*": ACCEPTED_IMAGE_TYPES,
    ...(acceptPdf ? { "application/pdf": [".pdf"] } : {}),
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: acceptConfig,
    maxFiles,
  });

  const hasSavedServerFiles = existingFiles && existingFiles.length > 0;

  return (
    <div className={cn("space-y-3", wrapperClassName)}>
      {label && (
        <p className="font-medium text-xs md:text-sm text-gray-700">{label}</p>
      )}
      {helperText && (
        <p className="text-xs text-gray-500 -mt-1">{helperText}</p>
      )}

      {hasSavedServerFiles && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
              <FileCheck2 className="w-4 h-4 text-emerald-600" />
              Saved on server
            </span>
            <span className="text-[11px] text-emerald-700">
              Upload a new file below only if you want to replace it
            </span>
          </div>
          <div className="space-y-1.5">
            {existingFiles.map((file) => (
              <div
                key={file.id}
                className="flex items-center justify-between gap-2 rounded-md bg-white px-3 py-2 border border-emerald-100 text-xs"
              >
                <span className="truncate font-medium text-gray-800">
                  {file.fileName || "Bank Statement"}
                </span>
                <a
                  href={file.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline shrink-0"
                >
                  <span>View</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            ))}
          </div>
        </div>
      )}

      <div
        {...getRootProps()}
        className={cn(
          "relative flex flex-col items-center justify-center w-full py-6 px-4 border-2 border-dashed rounded-lg cursor-pointer transition-colors",
          isDragActive
            ? "border-primary bg-primary/5"
            : "border-gray-300 bg-gray-50 hover:bg-gray-100"
        )}
      >
        <input {...getInputProps()} />
        <div className="border bg-white p-2 rounded-md shadow-xs">
          <UploadCloud className="w-5 h-5 text-gray-600" />
        </div>
        <p className="mt-2 text-sm text-gray-700">
          <span className="font-semibold text-primary">Click to upload</span> or
          drag and drop
        </p>
        <p className="text-xs text-gray-500 mt-0.5 text-center">
          {acceptPdf
            ? `PDF, PNG, or JPG (up to ${maxFiles} files, max ${maxSizeMb} MB each)`
            : `PNG or JPG (up to ${maxFiles} files, max ${maxSizeMb} MB each)`}
        </p>
      </div>

      {files && files.length > 0 && (
        <div className="space-y-2">
          <p className="font-medium text-xs text-gray-600">
            Selected files ({files.length})
          </p>
          <div className="space-y-2">
            {files.map((selectedFile, index) => (
              <UploadedDoc
                key={`${selectedFile.name}-${selectedFile.size}-${index}`}
                fileName={selectedFile.name}
                fileSize={selectedFile.size}
                deleteFile={removeFile}
              />
            ))}
          </div>
        </div>
      )}

      {errorMessage && <ErrorMessage errorMessage={errorMessage} />}
    </div>
  );
};

export default DocumentUpload;
