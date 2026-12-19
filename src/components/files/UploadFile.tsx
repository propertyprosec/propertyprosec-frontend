"use client";

import { cn } from "@/lib/utils";
import { Plus, UploadCloud } from "lucide-react";
import React, { useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { ACCEPTED_IMAGE_TYPES } from "@/constants/files";
import { isFileSizeGreaterThan } from "@/lib/files";
import { showToaster } from "@/lib/general";
import UploadedDoc from "./UploadedDoc";

export interface FileUploadProgress {
  progress: number;
  File: File;
  source: any | null;
}

interface Props {
  wrapperClass?: string;
  files: File[] | undefined;
  setFiles: React.Dispatch<React.SetStateAction<File[] | undefined>>;
  compact?: boolean;
}

const MAX_FILE_SIZE_MB = 10;
const MAX_FILES_COUNT = 3;

const UploadFile = (props: Props) => {
  const { files, setFiles, compact = false } = props;

  const removeFile = (filename: string) => {
    setFiles((prevFiles) => prevFiles?.filter((item) => item.name !== filename));
  };

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const validFiles = acceptedFiles.filter(
        (file) => !isFileSizeGreaterThan(file, MAX_FILE_SIZE_MB)
      );

      if (validFiles.length !== acceptedFiles.length) {
        showToaster(
          `Some files exceeded the ${MAX_FILE_SIZE_MB}MB limit and were skipped`,
          "destructive"
        );
        return;
      }

      if (validFiles.length === 0) return;

      const totalFiles = (files?.length || 0) + validFiles.length;
      if (totalFiles > MAX_FILES_COUNT) {
        showToaster(
          `You can attach up to ${MAX_FILES_COUNT} files per document`,
          "destructive"
        );
        return;
      }

      setFiles((prevFiles) =>
        prevFiles ? [...prevFiles, ...validFiles] : validFiles
      );
    },
    [setFiles, files]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/*": ACCEPTED_IMAGE_TYPES,
      "application/pdf": [".pdf", ".PDF"],
    },
  });

  const hasQueuedFiles = Boolean(files && files.length > 0);
  const useCompactTrigger = compact || hasQueuedFiles;

  return (
    <div className={cn("space-y-2.5", props.wrapperClass)}>
      {hasQueuedFiles && (
        <div className="space-y-2">
          {files!.map((selectedFile, index) => (
            <UploadedDoc
              key={`${selectedFile.name}-${selectedFile.size}-${index}`}
              fileName={selectedFile.name}
              fileSize={selectedFile.size}
              localFile={selectedFile}
              statusLabel="Ready to save"
              deleteFile={removeFile}
            />
          ))}
        </div>
      )}

      <div
        {...getRootProps()}
        className={cn(
          "border border-dashed rounded-md cursor-pointer transition-colors",
          isDragActive
            ? "border-primary bg-primary/5"
            : "border-gray-300 bg-gray-50/70 hover:bg-gray-100/70 hover:border-gray-400",
          useCompactTrigger ? "px-3.5 py-2.5" : "px-4 py-4"
        )}
      >
        <input {...getInputProps()} />
        {useCompactTrigger ? (
          <div className="flex items-center justify-between gap-2 text-xs text-gray-600">
            <span className="inline-flex items-center gap-1.5 font-medium text-gray-700">
              <Plus className="w-3.5 h-3.5 text-gray-500" />
              {isDragActive ? "Drop file here" : "Add file"}
            </span>
            <span className="text-gray-400">PDF, PNG, JPG up to 10MB</span>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md border border-gray-200 bg-white flex items-center justify-center shrink-0 text-gray-500">
              <UploadCloud className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-sm text-gray-700">
                <span className="font-medium text-gray-900">
                  {isDragActive ? "Drop files here" : "Click to upload"}
                </span>{" "}
                {!isDragActive && (
                  <span className="text-gray-500">or drag and drop</span>
                )}
              </p>
              <p className="text-xs text-gray-500 mt-0.5">
                PDF, PNG, JPG or WebP (max 10MB)
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default UploadFile;
