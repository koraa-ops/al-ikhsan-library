"use client";

import React, { useEffect, useState } from "react";

interface BookCoverProps {
  title: string;
  coverImage?: string;
  coverColor: string;
  size?: "sm" | "md" | "lg";
}

const SIZE_CLASSES = {
  sm: "h-11 w-8 rounded-md",
  md: "h-14 w-10 rounded-md",
  lg: "h-24 w-[68px] rounded-lg",
};

export default function BookCover({
  title,
  coverImage,
  coverColor,
  size = "sm",
}: BookCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [coverImage]);

  const showImage = Boolean(coverImage?.trim()) && !imgFailed;
  const initials = title
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  if (showImage) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden border border-[#1f1b16]/12 bg-[#f1eee7] ${SIZE_CLASSES[size]}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={coverImage}
          alt={`Sampul ${title}`}
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden border border-[#1f1b16]/10 text-[#fdfcf9] ${SIZE_CLASSES[size]}`}
      style={{ backgroundColor: coverColor }}
    >
      <span className="absolute inset-y-0 left-0 w-1 bg-black/15" />
      <span className="font-mono text-xs font-medium tracking-tight opacity-90">
        {initials || "BK"}
      </span>
    </div>
  );
}
