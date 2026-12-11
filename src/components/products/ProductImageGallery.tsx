"use client";

import { IProduct } from "@/interface/product";
import Image from "next/image";
import React, { useState } from "react";
import { PlayCircle, ChevronLeft, ChevronRight, Package } from "lucide-react";
import {
  getFileCaption,
  isVideoFile,
  isVideoUrl,
  normalizeMediaUrl,
} from "@/lib/files";

interface Props {
  product: IProduct;
}

const ProductImageGallery = ({ product }: Props) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  const files = product?.files || [];
  const activeFile = files[currentIndex];
  const activeCaption = getFileCaption(activeFile);
  const activeIsVideo = activeFile ? isVideoFile(activeFile) : false;
  const normalizedDefaultImageUrl = normalizeMediaUrl(product.defaultImageUrl);
  const imageWidth = 800;
  const imageHeight = 500;

  const handleDotClick = (index: number) => {
    setCurrentIndex(index);
  };

  const handleKeyboardNavigation = (e: React.KeyboardEvent) => {
    if (!files || files.length <= 1) return;

    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setCurrentIndex((prev) => (prev === 0 ? files.length - 1 : prev - 1));
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setCurrentIndex((prev) => (prev === files.length - 1 ? 0 : prev + 1));
    }
  };

  if (!files.length && !normalizedDefaultImageUrl) {
    return (
      <div className="relative w-full h-[320px] sm:h-[420px] overflow-hidden rounded-xl border border-gray-200 flex items-center justify-center bg-gray-100 text-gray-400">
        <div className="flex flex-col items-center gap-2">
          <Package className="w-12 h-12 stroke-[1.5]" />
          <span className="text-sm">No product images available</span>
        </div>
      </div>
    );
  }

  if (!files.length && normalizedDefaultImageUrl) {
    return (
      <div className="relative w-full h-[320px] sm:h-[420px] overflow-hidden rounded-xl border border-gray-200 bg-gray-100">
        {isVideoUrl(normalizedDefaultImageUrl) ? (
          <video
            src={normalizedDefaultImageUrl}
            width={imageWidth}
            height={imageHeight}
            controls
            className="object-cover w-full h-full"
            preload="metadata"
          >
            Your browser does not support the video tag.
          </video>
        ) : (
          <Image
            src={normalizedDefaultImageUrl}
            alt={product.title || "Product image"}
            width={imageWidth}
            height={imageHeight}
            className="object-cover w-full h-full"
          />
        )}
      </div>
    );
  }

  return (
    <div
      className="relative"
      tabIndex={0}
      onKeyDown={handleKeyboardNavigation}
      role="region"
      aria-label="Product media carousel"
    >
      <div className="relative w-full h-[320px] sm:h-[420px] overflow-hidden rounded-xl border border-gray-200 bg-gray-100">
        {files.map((file, index) => {
          const isVideo = isVideoFile(file);
          const caption = getFileCaption(file);
          const mediaUrl = normalizeMediaUrl(file.fileUrl);

          if (!mediaUrl) return null;

          return (
            <div
              key={file.id || index}
              className={`absolute inset-0 transition-opacity duration-300 ${
                currentIndex === index
                  ? "opacity-100 z-[1]"
                  : "opacity-0 pointer-events-none"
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
                      ? `${product.title || "Product Image"} - ${caption}`
                      : product.title || "Product Image"
                  }
                  width={imageWidth}
                  height={imageHeight}
                  className="object-cover w-full h-full"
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

        {files.length > 0 && (
          <div className="absolute bottom-3 right-3 z-10 bg-black/65 backdrop-blur-sm text-white text-xs font-medium px-2.5 py-1 rounded-md">
            {currentIndex + 1} / {files.length}
          </div>
        )}

        {files.length > 1 && (
          <>
            <button
              type="button"
              onClick={() =>
                setCurrentIndex((prev) =>
                  prev === 0 ? files.length - 1 : prev - 1
                )
              }
              className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-gray-900 shadow-sm rounded-full p-2 transition-all z-10"
              aria-label="Previous media"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() =>
                setCurrentIndex((prev) =>
                  prev === files.length - 1 ? 0 : prev + 1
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

      {files.length > 1 && (
        <div className="flex items-center gap-2.5 mt-3 overflow-x-auto pb-1">
          {files.map((file, index) => {
            const isVideo = isVideoFile(file);
            const thumbCaption = getFileCaption(file);
            const mediaUrl = normalizeMediaUrl(file.fileUrl);
            if (!mediaUrl) return null;

            return (
              <button
                type="button"
                key={file.id || index}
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
    </div>
  );
};

export default ProductImageGallery;
