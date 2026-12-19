"use client";

import { convertBytesToMB } from "@/lib/files";
import { cn } from "@/lib/utils";
import { ExternalLink, FileText, Trash2 } from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";

interface Props {
  deleteFile?: (filename: string) => void;
  deleteUploadedFile?: () => void;
  fileSize: number;
  fileName: string;
  hideDelete?: boolean;
  wrapperClass?: string;
  viewFile?: () => void;
  fileUrl?: string;
  localFile?: File;
  statusLabel?: string;
}

const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "gif", "bmp", "svg"];

function hasImageExtension(value?: string): boolean {
  if (!value) return false;
  const clean = value.split("?")[0].split("#")[0];
  const ext = clean.split(".").pop()?.toLowerCase() || "";
  return IMAGE_EXTENSIONS.includes(ext);
}

const UploadedDoc = (props: Props) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (props.localFile && props.localFile.type?.startsWith("image/")) {
      const objectUrl = URL.createObjectURL(props.localFile);
      setLocalPreviewUrl(objectUrl);
      return () => {
        URL.revokeObjectURL(objectUrl);
      };
    }
    setLocalPreviewUrl(null);
  }, [props.localFile]);

  const thumbnailSrc = useMemo(() => {
    if (imgFailed) return null;
    if (localPreviewUrl) return localPreviewUrl;
    if (
      props.fileUrl &&
      (hasImageExtension(props.fileName) || hasImageExtension(props.fileUrl))
    ) {
      return props.fileUrl;
    }
    return null;
  }, [imgFailed, localPreviewUrl, props.fileName, props.fileUrl]);

  const safeSize =
    typeof props.fileSize === "number" && props.fileSize >= 0
      ? props.fileSize
      : 0;

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 rounded-md border border-gray-200 bg-white px-3 py-2.5 transition-colors hover:border-gray-300",
        props.wrapperClass
      )}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div className="w-10 h-10 rounded border border-gray-200 bg-gray-50 flex items-center justify-center shrink-0 overflow-hidden">
          {thumbnailSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={thumbnailSrc}
              alt={props.fileName}
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <FileText className="w-4 h-4 text-gray-500" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          {props.viewFile ? (
            <button
              type="button"
              onClick={props.viewFile}
              title={props.fileName}
              className="text-sm font-medium text-gray-900 hover:text-primary hover:underline truncate block max-w-full text-left"
            >
              {props.fileName}
            </button>
          ) : (
            <p
              title={props.fileName}
              className="text-sm font-medium text-gray-900 truncate"
            >
              {props.fileName}
            </p>
          )}
          <div className="flex items-center gap-1.5 text-xs text-gray-500 mt-0.5">
            {safeSize > 0 && <span>{convertBytesToMB(safeSize)}</span>}
            {safeSize > 0 && props.statusLabel && <span>•</span>}
            {props.statusLabel && (
              <span className="text-amber-700 font-medium">
                {props.statusLabel}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {props.viewFile && (
          <button
            type="button"
            onClick={props.viewFile}
            title="Open file"
            className="p-1.5 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
          >
            <ExternalLink className="w-4 h-4" />
          </button>
        )}

        {!props.hideDelete && (props.deleteFile || props.deleteUploadedFile) && (
          <button
            onClick={() => {
              props.deleteUploadedFile?.();
              props.deleteFile?.(props.fileName);
            }}
            type="button"
            title="Remove file"
            className="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};

export default UploadedDoc;
