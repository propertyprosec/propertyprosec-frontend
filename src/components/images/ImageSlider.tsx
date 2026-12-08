"use client";

import { coverImages } from "@/store/data/mockImages";
import Image, { StaticImageData } from "next/image";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import { PROPERTIES_ROUTE, PRODUCTS_ROUTE, SIGN_IN_ROUTE } from "@/constants/routes";
import { ArrowRight, Building2, ShieldCheck } from "lucide-react";

const ImageSliderWrapper = () => {
  return (
    <div className="relative bg-grey9">
      <div className="h-[460px] max-h-[460px] hidden md:block">
        <ImageSlider images={coverImages.desktop} />
      </div>

      <div className="h-[440px] max-h-[440px] md:hidden">
        <ImageSlider images={coverImages.mobile} />
      </div>

      {/* Editorial Hero Content Overlay */}
      <div className="absolute inset-0 bg-black/55 flex items-center">
        <div className="mx-auto max-w-screen-xl w-full px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm text-white text-xs font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-sky-300" />
              <span>Verified Listings, Rent Financing &amp; Property Marketplace</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-white tracking-tight leading-[1.15]">
              Find, Finance &amp; Furnish Your Next Property With Confidence.
            </h1>
            <p className="text-sm sm:text-base text-gray-200 leading-relaxed max-w-xl">
              Discover inspected properties for rent and sale, access flexible rent financing, and source quality building and home products from verified sellers.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                href={PROPERTIES_ROUTE}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-primary hover:bg-blue400 text-white text-sm font-semibold transition-colors shadow-sm"
                prefetch
              >
                <Building2 className="w-4 h-4" />
                <span>Browse Properties</span>
              </Link>
              <Link
                href={PRODUCTS_ROUTE}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white/10 hover:bg-white/20 text-white border border-white/25 backdrop-blur-sm text-sm font-medium transition-colors"
                prefetch
              >
                <span>Explore Marketplace</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ImageSliderProps {
  images: { name: string; src: StaticImageData }[];
}

const ImageSlider: React.FC<ImageSliderProps> = ({ images }) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % images.length);
    }, 5000);

    return () => {
      clearInterval(interval);
    };
  }, [images.length]);

  return (
    <div className="w-full h-full overflow-hidden relative">
      {images.map((image, index) => (
        <Image
          key={index}
          src={image.src}
          width={1400}
          height={500}
          alt={`Slide ${index + 1}`}
          priority={index === 0}
          className={`absolute top-0 left-0 w-full h-full object-cover transition-opacity duration-1000 ease-in-out ${
            index === currentIndex ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}
    </div>
  );
};

export default ImageSliderWrapper;
