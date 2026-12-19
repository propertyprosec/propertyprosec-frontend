import React from "react";
import { useMutation } from "@tanstack/react-query";
import UploadFile from "./UploadFile";
import UploadedDoc from "./UploadedDoc";
import { useUser } from "@/hooks/useUser";
import { deleteFile } from "@/services/user.service";
import { IProfileFileInterface } from "@/interface/file";
import { extractServerErrorMessage, showToaster } from "@/lib/general";
import { IUser } from "@/interface/user";
import { revalidateCurrentUser } from "@/actions/user";
import { cn } from "@/lib/utils";

interface UploadedDocDisplayProps {
  uploadedFiles: IProfileFileInterface[];
  files: File[] | undefined;
  setFiles: React.Dispatch<React.SetStateAction<File[] | undefined>>;
  token: string;
  label?: string;
  description?: string;
  className?: string;
}

function parseFileMeta(meta?: string): { clientName?: string; size?: number } {
  if (!meta) return {};
  try {
    const parsed = JSON.parse(meta);
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

const UploadedDocDisplay: React.FC<UploadedDocDisplayProps> = ({
  uploadedFiles,
  files,
  setFiles,
  token,
  label,
  description,
  className,
}) => {
  const { updateUser, user, refetchUser } = useUser();

  const mutation = useMutation({
    mutationFn: deleteFile,
    onSuccess: (data) => {
      if (!data?.data) return;
      const userInfo = {
        ...user,
        ...data?.data,
      };
      showToaster("File deleted successfully", "success");
      updateUser(userInfo as IUser, token);
      revalidateCurrentUser().catch((error) => {
        console.error("Failed to revalidate user-info tag:", error);
      });
      refetchUser(token);
    },
    onError: (error) => {
      const errorMessage =
        extractServerErrorMessage(error) || "An error occurred";
      showToaster(errorMessage, "destructive");
    },
  });

  const handleDeleteFile = async (file: IProfileFileInterface) => {
    try {
      await mutation.mutateAsync({
        fileId: file.id,
        token,
      });
    } catch (error) {
      console.error("Error deleting file:", error);
      throw error;
    }
  };

  const handleViewFile = (file: IProfileFileInterface) => {
    window.open(file.fileUrl, "_blank", "noopener,noreferrer");
  };

  const hasSaved = uploadedFiles.length > 0;
  const hasQueued = Boolean(files && files.length > 0);

  return (
    <div className={cn("space-y-2.5", className)}>
      {label && (
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <p className="text-sm font-medium text-gray-900">{label}</p>
            {description && (
              <p className="text-xs text-gray-500 mt-0.5">{description}</p>
            )}
          </div>
          <span
            className={cn(
              "text-xs font-medium shrink-0",
              hasSaved
                ? "text-emerald-700"
                : hasQueued
                  ? "text-amber-700"
                  : "text-gray-400"
            )}
          >
            {hasSaved
              ? `${uploadedFiles.length} uploaded`
              : hasQueued
                ? "Pending save"
                : "Not uploaded"}
          </span>
        </div>
      )}

      {hasSaved && (
        <div className="space-y-2">
          {uploadedFiles.map((file) => {
            const meta = parseFileMeta(file.meta);
            return (
              <UploadedDoc
                key={file.id}
                fileName={meta.clientName || file.fileName || "Uploaded Document"}
                fileSize={typeof meta.size === "number" ? meta.size : 0}
                fileUrl={file.fileUrl}
                deleteUploadedFile={() => handleDeleteFile(file)}
                viewFile={() => handleViewFile(file)}
              />
            );
          })}
        </div>
      )}

      <UploadFile
        wrapperClass="mb-0"
        files={files}
        setFiles={setFiles}
        compact={hasSaved}
      />
    </div>
  );
};

export default UploadedDocDisplay;
