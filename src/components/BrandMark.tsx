"use client";

import React, { useEffect, useState } from "react";
import { BrandLogoIcon } from "@/components/icons/LibraryIcons";

interface BrandMarkProps {
  logoUrl?: string;
  size?: "sm" | "md" | "lg";
  inverted?: boolean;
}

const CONTAINER_SIZES = {
  sm: "h-7 w-7 rounded-md",
  md: "h-8 w-8 rounded-lg",
  lg: "h-10 w-10 rounded-xl",
};

const ICON_SIZES = {
  sm: "h-4 w-4",
  md: "h-[18px] w-[18px]",
  lg: "h-5 w-5",
};

/**
 * Menampilkan logo resmi MTs Al Ikhsan Beji jika tersedia:
 * 1) Logo yang diunggah lewat halaman Pengaturan (settings.schoolLogo)
 * 2) File statis di /public/logo-madrasah.png
 * 3) Fallback otomatis ke emblem flat Lentera Ilmu (SVG) tanpa broken image
 */
export default function BrandMark({
  logoUrl,
  size = "md",
  inverted = false,
}: BrandMarkProps) {
  const primarySrc = logoUrl?.trim() || "/logo-madrasah.png";
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [primarySrc]);

  if (!failed) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center overflow-hidden ${CONTAINER_SIZES[size]} ${
          inverted
            ? "bg-white/95 p-0.5"
            : "border border-[#1f1b16]/10 bg-[#fdfcf9] p-0.5"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={primarySrc}
          alt="Logo MTs Al Ikhsan Beji"
          onError={() => setFailed(true)}
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center ${CONTAINER_SIZES[size]} ${
        inverted
          ? "bg-[#fdfcf9]/15 text-[#fdfcf9]"
          : "bg-[#0f5c4d] text-[#fdfcf9]"
      }`}
    >
      <BrandLogoIcon className={ICON_SIZES[size]} />
    </div>
  );
}
