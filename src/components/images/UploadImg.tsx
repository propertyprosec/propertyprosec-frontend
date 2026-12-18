import React, { SetStateAction, useEffect, useRef, useState } from "react";
import { useMediaQuery } from "usehooks-ts";
import CustomButton from "../buttons/CustomButton";
import { cn } from "@/lib/utils";
import { FileVideo, Image as ImageIcon, X } from "lucide-react"; // Import FileVideo icon
import { FileData } from "@/interface/file";
import { ImagePreview, SelectedImagePreview, UploadImageFormat } from "@/interface/image";
import Image from "next/image";

interface Props
  extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, "placeholder"> {
  preview: ImagePreview;
  format: UploadImageFormat;
  selected?: SelectedImagePreview | null;
  setSelected?: React.Dispatch<
    SetStateAction<SelectedImagePreview | null>
  >;
  isSaved?: boolean;
  setSelectedPhotos?: React.Dispatch<SetStateAction<ImagePreview[] | null>>;
  selectedPhotos?: ImagePreview[] | null;
  file?: FileData;
  setDeletedFiles?: React.Dispatch<SetStateAction<string[]>>;
  deletedFiles?: string[];
  isUploaded?: boolean;
  isExisting?: boolean;
  onRemoveExistingImage?: (imageId: string) => void;
  onRemoveNewFile?: (fileName: string) => void;
  imageId?: string;
  caption?: string;
}

export default function UploadImg({
  preview,
  format,
  selected,
  setSelected,
  isSaved,
  setSelectedPhotos,
  selectedPhotos,
  file,
  setDeletedFiles,
  deletedFiles,
  isUploaded,
  isExisting,
  onRemoveExistingImage,
  onRemoveNewFile,
  imageId,
  caption,
  ...props
}: Props) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [isDeleted, setIsDeleted] = useState(false);
  const isSm = useMediaQuery("(min-width: 640px)");

  useEffect(() => {
    if (!file?.id) return;
    if (deletedFiles?.includes(file?.id)) {
      setIsDeleted(true);
    } else {
      setIsDeleted(false);
    }
  }, [deletedFiles, file?.id]);

  const handleSetSelected = () => {
    setSelected?.({
      image: preview,
      fileName: file ? file.id : preview.name,
    });
  };

  const handleImgClick = () => {
    if (isDeleted) {
      setDeletedFiles?.((prev) => {
        const fileId = file?.id;
        if (!prev || !fileId) {
          return prev;
        }
        return prev.filter((id) => id !== fileId);
      });
      return;
    }
    handleSetSelected();
  };

  const handleDeleteClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    if (selected && selected?.image?.url === preview.url) {
      const remaining = selectedPhotos?.filter(
        (photo) => photo.url !== preview.url
      );
      if (remaining && remaining.length > 0) {
        setSelected?.({
          image: remaining[0],
          fileName: remaining[0].name,
        });
      } else {
        setSelected?.(null);
      }
    }

    if (isExisting && imageId && onRemoveExistingImage) {
      onRemoveExistingImage(imageId);
      return;
    }

    if (isUploaded) {
      const newSelectedPhotos = selectedPhotos?.filter(
        (photo) => photo.url !== preview.url
      );
      setSelectedPhotos?.(newSelectedPhotos || null);
      onRemoveNewFile?.(preview.name);
      return;
    }

    setDeletedFiles?.((prev) => {
      const fileId = file?.id;
      if (!fileId) {
        return prev;
      }
      if (!prev || prev.includes(fileId)) {
        return prev;
      }
      return [...prev, fileId];
    });
  };

  const isMultiple = format === "multiple";
  const thumbnailWidth = isMultiple ? (isSm ? 130 : 96) : isSm ? 380 : 280;
  const thumbnailHeight = isMultiple ? (isSm ? 120 : 90) : isSm ? 280 : 220;

  const previewWrapperClass = cn(
    `
        relative
        flex
        cursor-pointer
        items-center
        justify-center
        overflow-hidden
        rounded-[7px]
        bg-gray-900
      `,
    {
      "border-[1px] border-white outline outline-[3px] outline-primary":
        selected?.image?.url === preview.url,
      "aspect-[13/12]": isMultiple,
    }
  );

  const showDeleteButton = (isSaved && !isDeleted) || isUploaded;

  return (
    <div
      className={cn("group relative", {
        "opacity-20": isDeleted,
        "h-full w-full": format === "single",
      })}
    >
      {showDeleteButton && (
        <CustomButton
          aria-label={`Delete ${preview.name}`}
          title="Delete"
          type="button"
          variant={"icon"}
          className={cn(
            "absolute z-20 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 p-0 text-white shadow-sm backdrop-blur-sm transition-colors after:hidden hover:bg-red-600 hover:text-white",
            isMultiple ? "right-1 top-1" : "right-2 top-2 h-7 w-7"
          )}
          onClick={handleDeleteClick}
          ref={buttonRef as any}
        >
          <X className={isMultiple ? "h-3.5 w-3.5" : "h-4 w-4"} />
        </CustomButton>
      )}

      {preview.file.type.startsWith("image/") ? (
        <div
          className={previewWrapperClass}
          style={{ width: thumbnailWidth, height: thumbnailHeight }}
          onClick={handleImgClick}
        >
          <Image
            src={preview.url}
            alt={preview.name}
            title={preview.name}
            width={thumbnailWidth}
            height={thumbnailHeight}
            sizes={isMultiple ? "(min-width: 640px) 130px, 96px" : "(min-width: 640px) 380px, 280px"}
            className="h-full w-full object-cover"
            aria-label={
              "You are trying to upload this file named: " + preview.name
            }
          />
          <ImageIcon className="absolute" />
        </div>
      ) : preview.file.type.startsWith("video/") ? (
        <div
          style={{ width: thumbnailWidth, height: thumbnailHeight }}
          className={previewWrapperClass}
          onClick={handleImgClick}
        >
          <video
            src={preview.url}
            title={preview.name}
            style={{ width: thumbnailWidth, height: thumbnailHeight }}
            className="h-full w-full object-cover"
            aria-label={
              "You are trying to upload this file named: " + preview.name
            }
          ></video>
          <FileVideo className="absolute" />
        </div>
      ) : null}

      {caption && (
        <div
          title={caption}
          className="pointer-events-none absolute bottom-1 left-1 right-1 truncate rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white"
        >
          {caption}
        </div>
      )}
    </div>
  );
}
