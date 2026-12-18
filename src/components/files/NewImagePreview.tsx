import React, { Dispatch, SetStateAction } from "react";
import { UploadImageFormat } from "../../../interface/image";
import UploadWithImageDisplay, {
  SelectedImagePreview,
} from "./UploadWithImageDisplay";
import { cn } from "@/lib/utils";
import { normalizeMediaUrl } from "@/lib/files";
import Image from "next/image";
import { Trash2 } from "lucide-react";
import CustomInput from "../inputs/CustomInput";

export interface IExistingImage {
  id: string;
  url: string;
  itemId: string;
  mimeType?: string;
}

interface Props {
  name: string;
  wrapperClass?: string;
  uploadAreaClass?: string;
  files: File[] | undefined;
  isMultiple?: boolean;
  errorMessage?: string;
  errorClass?: string;
  format: UploadImageFormat;
  selectedPhoto: SelectedImagePreview;
  setSelectedPhoto: React.Dispatch<
    React.SetStateAction<SelectedImagePreview | null>
  >;
  setFiles: React.Dispatch<React.SetStateAction<File[] | undefined>>;
  setHasError?: React.Dispatch<React.SetStateAction<boolean>>;
  setErrorMessage?: React.Dispatch<React.SetStateAction<string>>;
  fileType: "image" | "video" | "both"; // default is image
  maxFileNumber?: number;
  existingImages: IExistingImage[] | null;
  isVideoUploadAllowed?: boolean;
  onRemoveExistingImage?: (imageId: string) => void;
  onRemoveNewFile?: (fileName: string) => void;
  captions?: Record<string, string>;
  onCaptionChange?: (key: string, caption: string) => void;
  captionPlaceholder?: string;
  captionSuggestions?: string[];
  onBeforeFilesSelect?: (files: File[]) => boolean;
}

const NewImagePreview = (props: Props) => {
  const [selected, setSelected] = React.useState<
    SelectedImagePreview | undefined
  >();

  React.useEffect(() => {
    setSelected(props.selectedPhoto ?? undefined);
  }, [props.selectedPhoto]);

  const fileType = selected?.image?.file?.type ?? "";
  const isImage = fileType.startsWith("image");
  const isVideo = fileType.startsWith("video");
  const selectedKey = selected?.fileName || selected?.image?.name || "";
  const currentCaption = selectedKey ? props.captions?.[selectedKey] ?? "" : "";

  const handleDeleteSelected = () => {
    if (!selectedKey) return;
    if (selectedKey.startsWith("image-")) {
      const imageId = selectedKey.replace("image-", "");
      props.onRemoveExistingImage?.(imageId);
    } else {
      props.setFiles((prev) =>
        prev ? prev.filter((f) => f.name !== selectedKey) : prev
      );
      props.onRemoveNewFile?.(selectedKey);
    }
    props.setSelectedPhoto(null);
  };

  const previewWrapperClasses = cn(
    "relative mx-auto w-full overflow-hidden rounded-lg bg-neutral-100 sm:mx-0",
    "max-w-[240px] h-[200px]",
    "sm:max-w-[320px] sm:h-[240px]",
    "md:max-w-[360px] md:h-[260px]",
    "lg:max-w-[420px] lg:h-[300px]",
    "xl:max-w-[480px] xl:h-[340px]"
  );

  return (
    <div
      className={cn(`
        flex
        h-full
        w-full
        flex-col
        justify-between
        gap-x-4
        gap-y-6
        sm:flex-row
      `)}
    >
      {selected && (
        <div className="space-y-3 sm:basis-[50%]">
          {isImage ? (
            <div className={previewWrapperClasses}>
              <button
                type="button"
                onClick={handleDeleteSelected}
                aria-label="Delete selected image"
                title="Delete"
                className="absolute right-2 top-2 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white shadow-sm backdrop-blur-sm transition-colors hover:bg-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <Image
                src={normalizeMediaUrl(selected.image.url)}
                alt={currentCaption || selected.fileName}
                fill
                sizes="(min-width: 1280px) 480px, (min-width: 1024px) 420px, (min-width: 768px) 360px, (min-width: 640px) 320px, 240px"
                className="object-contain"
              />
            </div>
          ) : isVideo ? (
            <div className={previewWrapperClasses}>
              <button
                type="button"
                onClick={handleDeleteSelected}
                aria-label="Delete selected video"
                title="Delete"
                className="absolute right-2 top-2 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white shadow-sm backdrop-blur-sm transition-colors hover:bg-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <video
                controls
                src={normalizeMediaUrl(selected.image.url)}
                className="h-full w-full object-contain"
              >
                Your browser does not support the video tag.
              </video>
            </div>
          ) : null}

          {props.onCaptionChange && selectedKey && (
            <div className="max-w-[480px] space-y-2 rounded-xl border border-gray-200 bg-gray-50/80 p-3">
              <CustomInput
                label={`Image Caption${
                  !selectedKey.startsWith("image-")
                    ? ` (${selectedKey})`
                    : ""
                }`}
                type="text"
                maxLength={120}
                value={currentCaption}
                onChange={(e) =>
                  props.onCaptionChange?.(selectedKey, e.target.value)
                }
                placeholder={
                  props.captionPlaceholder ||
                  "Add a caption for the selected photo (optional)"
                }
              />

              {props.captionSuggestions &&
                props.captionSuggestions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {props.captionSuggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() =>
                          props.onCaptionChange?.(selectedKey, suggestion)
                        }
                        className={cn(
                          "px-2 py-0.5 rounded-md text-[11px] font-medium border transition-colors",
                          currentCaption === suggestion
                            ? "bg-primary text-white border-primary"
                            : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"
                        )}
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                )}
            </div>
          )}
        </div>
      )}
      <div className="sm:basis-[50%] w-full">
        <UploadWithImageDisplay
          format="multiple"
          files={props.files}
          setFiles={props.setFiles}
          name="files"
          selectedPhoto={props.selectedPhoto}
          setSelectedPhoto={props.setSelectedPhoto}
          fileType={props.fileType}
          maxFileNumber={props.maxFileNumber}
          existingImages={props.existingImages}
          isVideoUploadAllowed={props.isVideoUploadAllowed}
          onBeforeFilesSelect={props.onBeforeFilesSelect}
          onRemoveExistingImage={props.onRemoveExistingImage}
          onRemoveNewFile={props.onRemoveNewFile}
          captions={props.captions}
        />
      </div>
    </div>
  );
};

export default NewImagePreview;
