import {
  ACCEPTED_IMAGE_TYPES,
  ACCEPTED_VIDEO_EXTENSIONS,
  ACCEPTED_VIDEO_TYPES,
} from "@/constants/files";
import { IPropertyFileRecord } from "@/interface/property";

/**
 * Converts bytes to megabytes with specified decimal places
 * @param bytes - The size in bytes
 * @param decimals - Number of decimal places (default: 2)
 * @returns Formatted string with MB suffix
 */
export function convertBytesToMB(bytes: number, decimals: number = 2): string {
  if (typeof bytes !== "number" || bytes < 0) {
    throw new Error("Bytes must be a positive number");
  }

  if (bytes === 0) return "0 MB";

  const MB = bytes / (1024 * 1024);
  return `${MB.toFixed(decimals)} MB`;
}

/**
 * Checks if a file's size exceeds the specified limit in MB
 * @param file - The File object to check
 * @param sizeInMB - Maximum allowed size in megabytes
 * @returns Boolean indicating if file exceeds size limit
 */
export function isFileSizeGreaterThan(file: File, sizeInMB: number): boolean {
  if (!(file instanceof File)) {
    throw new Error("First argument must be a File object");
  }

  if (typeof sizeInMB !== "number" || sizeInMB <= 0) {
    throw new Error("Size limit must be a positive number");
  }

  const fileSizeInMB = file.size / (1024 * 1024);
  return fileSizeInMB > sizeInMB;
}

/**
 * Downloads a PDF file from a URL or base64 data
 * @param params - Object containing fileName and url
 * @param params.fileName - Name for the downloaded file
 * @param params.url - URL or base64 string of the PDF
 */
export function downloadPdf({
  fileName,
  url,
}: {
  fileName: string;
  url: string;
}): void {
  if (!fileName || !url) {
    throw new Error("Both fileName and url are required");
  }

  try {
    let downloadUrl = url;

    // Handle base64 PDF data
    if (url.startsWith("data:application/pdf;base64,")) {
      const base64Data = url.split(",")[1];
      const byteCharacters = atob(base64Data);
      const byteNumbers = new Array(byteCharacters.length);

      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }

      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: "application/pdf" });
      downloadUrl = URL.createObjectURL(blob);
    }

    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = `${fileName}.pdf`;
    console.log("Download link created:", link);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Clean up object URL if we created one
    if (downloadUrl !== url) {
      URL.revokeObjectURL(downloadUrl);
    }
  } catch (error) {
    console.error("Error downloading PDF:", error);
    throw new Error("Failed to download PDF");
  }
}

/**
 * Generates a standardized invoice PDF filename
 * @param params - Object containing invoice details
 * @param params.planName - Name of the subscription plan
 * @param params.planDuration - Duration of the plan in months
 * @param params.reference - Payment reference number
 * @returns Formatted filename string
 */
export function generateInvoicePdfName({
  planName = "unknown-plan",
  planDuration = "0",
  reference = "unknown-ref",
}: {
  planName?: string;
  planDuration?: string | number;
  reference?: string;
}): string {
  // Clean and format the inputs
  const cleanPlanName = planName.replace(/[^a-zA-Z0-9-]/g, "-").toLowerCase();
  const cleanDuration = String(planDuration).replace(/\D/g, "");
  const cleanReference = reference.replace(/[^a-zA-Z0-9]/g, "-");

  return `propertysec-ng-invoice-${cleanPlanName}-${cleanDuration}months-${cleanReference}`;
}

const NORMALIZED_IMAGE_EXTENSIONS = new Set(
  ACCEPTED_IMAGE_TYPES.map((ext) => ext.toLowerCase())
);
const NORMALIZED_VIDEO_EXTENSIONS = new Set(
  ACCEPTED_VIDEO_EXTENSIONS.map((ext) => ext.toLowerCase())
);
const NORMALIZED_VIDEO_TYPES = new Set(
  ACCEPTED_VIDEO_TYPES.map((t) => t.toLowerCase())
);

const extractExtension = (value?: string | null): string => {
  if (!value) return "";
  const clean = value.split(/[?#]/)[0];
  const lastSegment = clean.split("/").pop() || "";
  const dotIndex = lastSegment.lastIndexOf(".");
  return dotIndex >= 0 ? lastSegment.slice(dotIndex).toLowerCase() : "";
};

/**
 * Ensures remote media URLs include a valid protocol (e.g. when R2_PUBLIC_URL
 * was configured without `https://`) while preserving local, data, and blob URLs.
 */
export const normalizeMediaUrl = (url?: string | null): string => {
  if (!url) return "";
  const trimmed = url.trim();
  if (!trimmed) return "";

  if (
    /^https?:\/\//i.test(trimmed) ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:")
  ) {
    if (trimmed.startsWith("//")) {
      return `https:${trimmed}`;
    }
    return trimmed;
  }

  return `https://${trimmed.replace(/^\/+/, "")}`;
};

export const isVideoUrl = (url?: string | null): boolean => {
  const ext = extractExtension(url);
  if (!ext) return false;
  if (NORMALIZED_IMAGE_EXTENSIONS.has(ext)) return false;
  return NORMALIZED_VIDEO_EXTENSIONS.has(ext);
};

export const isVideoFile = (
  file?: Partial<
    Pick<IPropertyFileRecord, "fileType" | "fileName" | "fileUrl" | "meta">
  > | null
): boolean => {
  if (!file) return false;

  const normalizedFileType = file.fileType?.toLowerCase().trim() || "";
  if (normalizedFileType === "video" || normalizedFileType.startsWith("video/")) {
    return true;
  }

  const ext =
    extractExtension(file.fileName) || extractExtension(file.fileUrl);
  if (ext && NORMALIZED_IMAGE_EXTENSIONS.has(ext)) {
    return false;
  }
  if (ext && NORMALIZED_VIDEO_EXTENSIONS.has(ext)) {
    return true;
  }

  let metaType = "";
  if (typeof file.meta === "string") {
    try {
      const meta = JSON.parse(file.meta);
      if (typeof meta?.type === "string") {
        metaType = meta.type.toLowerCase().trim();
      }
    } catch {
      // Ignore malformed meta JSON
    }
  } else if (file.meta && typeof file.meta === "object" && file.meta.type) {
    metaType = String(file.meta.type).toLowerCase().trim();
  }

  if (metaType) {
    if (metaType === "image" || metaType.startsWith("image/")) {
      return false;
    }
    if (
      metaType.startsWith("video/") ||
      NORMALIZED_VIDEO_TYPES.has(metaType)
    ) {
      return true;
    }
  }

  return false;
};

export const resolvePreviewImageUrl = (
  defaultImageUrl?: string | null,
  files?: Array<
    Partial<Pick<IPropertyFileRecord, "fileType" | "fileName" | "fileUrl" | "meta">>
  > | null
): string => {
  const normalizedDefault = normalizeMediaUrl(defaultImageUrl);
  if (normalizedDefault && !isVideoUrl(normalizedDefault)) {
    return normalizedDefault;
  }

  const firstImageFile = files?.find(
    (file) => Boolean(file?.fileUrl) && !isVideoFile(file)
  );
  if (firstImageFile?.fileUrl) {
    return normalizeMediaUrl(firstImageFile.fileUrl);
  }

  return "";
};

export const appendFiles = (
  formData: FormData,
  files: File[] | undefined,
  fieldName: string
) => {
  if (files) {
    files.forEach((file) => formData.append(`${fieldName}[]`, file));
  }
};

export const getFileCaption = (
  file?: { meta?: string | { caption?: string } | null } | null
): string => {
  if (!file?.meta) return "";
  if (typeof file.meta === "string") {
    try {
      const parsed = JSON.parse(file.meta);
      return typeof parsed?.caption === "string" ? parsed.caption.trim() : "";
    } catch {
      return "";
    }
  }
  if (typeof file.meta === "object" && typeof file.meta.caption === "string") {
    return file.meta.caption.trim();
  }
  return "";
};

export const appendCaptionsToFormData = (
  formData: FormData,
  filesToUpload: File[],
  captions: Record<string, string>,
  existingImages?: { id: string }[] | null
) => {
  const newFileCaptions: Record<string, string> = {};
  filesToUpload.forEach((file) => {
    const caption = captions[file.name]?.trim();
    if (caption) {
      newFileCaptions[file.name] = caption;
    }
  });
  if (Object.keys(newFileCaptions).length > 0) {
    formData.append("fileCaptions", JSON.stringify(newFileCaptions));
  }

  if (existingImages && existingImages.length > 0) {
    const existingCaptions: Record<string, string> = {};
    existingImages.forEach((img) => {
      const key = `image-${img.id}`;
      if (captions[key] !== undefined) {
        existingCaptions[img.id] = captions[key].trim();
      }
    });
    if (Object.keys(existingCaptions).length > 0) {
      formData.append("existingFileCaptions", JSON.stringify(existingCaptions));
    }
  }
};
