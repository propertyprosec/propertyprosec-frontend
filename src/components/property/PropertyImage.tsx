"use client";

import { USER_ROLE } from "@/constants/user";
import { useUser } from "@/hooks/useUser";
import { IProperty, IPropertyFileRecord } from "@/interface/property";
import Image from "next/image";
import React, { useState } from "react";
import { PlayCircle, ChevronLeft, ChevronRight } from "lucide-react";
import {
  getFileCaption,
  isVideoFile,
  normalizeMediaUrl,
  resolvePreviewImageUrl,
} from "@/lib/files";

interface Props {
  property: IProperty;
}

const PropertyImage = (props: Props) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const { user } = useUser();

  const files = props.property?.files || [];
  const activeFile = files[currentIndex];
  const activeCaption = getFileCaption(activeFile);
  const activeIsVideo = activeFile ? isVideoFile(activeFile) : false;
  const guestFile = files[0];
  const guestCaption = getFileCaption(guestFile);
  const guestImageUrl = resolvePreviewImageUrl(
    props.property.defaultImageUrl,
    files
  );
  const guestVideoUrl = !guestImageUrl
    ? normalizeMediaUrl(guestFile?.fileUrl || props.property.defaultImageUrl)
    : "";

  const handleDotClick = (index: number) => {
    setCurrentIndex(index);
  };

  const handleKeyboardNavigation = (e: React.KeyboardEvent) => {
    if (!props.property?.files || props.property.files.length <= 1) return;

    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setCurrentIndex((prev) =>
        prev === 0 ? props.property.files.length - 1 : prev - 1
      );
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setCurrentIndex((prev) =>
        prev === props.property.files.length - 1 ? 0 : prev + 1
      );
    }
  };

  const showAllImgs = () => {
    return Boolean(user);
  };

  // Fixed dimensions for all images
  const imageWidth = 800;
  const imageHeight = 500;

  return (
    <div
      className="relative"
      tabIndex={0}
      onKeyDown={handleKeyboardNavigation}
      role="region"
      aria-label="Property media carousel"
    >
      {!showAllImgs() ? (
        <div className="relative w-full h-[320px] sm:h-[420px] overflow-hidden rounded-xl border border-gray-200 bg-gray-100">
          {guestImageUrl ? (
            <Image
              src={guestImageUrl}
              alt={
                guestCaption
                  ? `${props.property.title || "Property image"} - ${guestCaption}`
                  : props.property.title || "Property image"
              }
              width={imageWidth}
              height={imageHeight}
              className="object-cover w-full h-full"
              style={{
                objectPosition: "center",
              }}
            />
          ) : guestVideoUrl ? (
            <video
              src={guestVideoUrl}
              width={imageWidth}
              height={imageHeight}
              controls
              className="object-cover w-full h-full"
              preload="metadata"
            >
              Your browser does not support the video tag.
            </video>
          ) : null}
          {guestCaption && (
            <div className="absolute bottom-3 left-3 z-10 max-w-[75%] bg-black/65 backdrop-blur-sm text-white text-xs sm:text-sm font-medium px-3 py-1.5 rounded-md truncate">
              {guestCaption}
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="relative w-full h-[320px] sm:h-[420px] overflow-hidden rounded-xl border border-gray-200 bg-gray-100">
            {props.property?.files.map((file, index) => {
              const isVideo = isVideoFile(file);
              const caption = getFileCaption(file);
              const mediaUrl = normalizeMediaUrl(file.fileUrl);

              if (!mediaUrl) return null;

              return (
                <div
                  key={index}
                  className={`absolute inset-0 transition-opacity duration-300 ${
                    currentIndex === index ? "opacity-100 z-[1]" : "opacity-0 pointer-events-none"
                  }`}
                >
                  {isVideo ? (
                    <div className="relative w-full h-full">
                      <video
                        src={mediaUrl}
                        width={imageWidth}
                        height={imageHeight}
                        controls
                        className="object-cover w-full h-full"
                        style={{
                          objectPosition: "center",
                        }}
                        preload="metadata"
                      >
                        Your browser does not support the video tag.
                      </video>
                      {currentIndex !== index && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                          <PlayCircle className="w-12 h-12 text-white opacity-80" />
                        </div>
                      )}
                    </div>
                  ) : (
                    <Image
                      src={mediaUrl}
                      alt={
                        caption
                          ? `${props.property.title || "Property Image"} - ${caption}`
                          : props.property.title || "Property Image"
                      }
                      width={imageWidth}
                      height={imageHeight}
                      className="object-cover w-full h-full"
                      style={{
                        objectPosition: "center",
                      }}
                    />
                  )}
                </div>
              );
            })}

            {activeCaption && (
              <div
                className={`absolute left-3 z-10 max-w-[70%] bg-black/65 backdrop-blur-sm text-white text-xs sm:text-sm font-medium px-3 py-1.5 rounded-md truncate ${
                  activeIsVideo ? "bottom-12" : "bottom-3"
                }`}
              >
                {activeCaption}
              </div>
            )}

            {/* Counter pill */}
            {props.property?.files && props.property.files.length > 0 && (
              <div className="absolute bottom-3 right-3 z-10 bg-black/65 backdrop-blur-sm text-white text-xs font-medium px-2.5 py-1 rounded-md">
                {currentIndex + 1} / {props.property.files.length}
              </div>
            )}

            {/* Navigation arrows - only show if there are multiple files */}
            {props.property?.files && props.property.files.length > 1 && (
              <>
                <button
                  onClick={() =>
                    setCurrentIndex((prev) =>
                      prev === 0 ? props.property.files.length - 1 : prev - 1
                    )
                  }
                  className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-gray-900 shadow-sm rounded-full p-2 transition-all z-10"
                  aria-label="Previous media"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={() =>
                    setCurrentIndex((prev) =>
                      prev === props.property.files.length - 1 ? 0 : prev + 1
                    )
                  }
                  className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-gray-900 shadow-sm rounded-full p-2 transition-all z-10"
                  aria-label="Next media"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {props.property?.files && props.property.files.length > 1 && (
            <div className="flex items-center gap-2.5 mt-3 overflow-x-auto pb-1">
              {props.property.files.map((file, index) => {
                const isVideo = isVideoFile(file);
                const thumbCaption = getFileCaption(file);
                const mediaUrl = normalizeMediaUrl(file.fileUrl);
                if (!mediaUrl) return null;

                return (
                  <button
                    key={index}
                    type="button"
                    title={thumbCaption || `View ${isVideo ? "Video" : "Image"} ${index + 1}`}
                    onClick={() => handleDotClick(index)}
                    className={`relative h-16 w-20 shrink-0 rounded-lg overflow-hidden border-2 transition-all ${
                      currentIndex === index
                        ? "border-primary ring-2 ring-primary/20"
                        : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                    aria-label={thumbCaption || `View ${isVideo ? "Video" : "Image"} ${index + 1}`}
                  >
                    {isVideo ? (
                      <div className="w-full h-full bg-gray-900 flex items-center justify-center">
                        <PlayCircle className="w-6 h-6 text-white" />
                      </div>
                    ) : (
                      <Image
                        src={mediaUrl}
                        alt={thumbCaption || `Thumbnail ${index + 1}`}
                        width={80}
                        height={64}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default PropertyImage;
