import React from "react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils/cn";

export type LogoPreset =
  | "navbar"
  | "footer"
  | "auth"
  | "sidebar"
  | "mobile-header"
  | "loading";

export type LogoVariant = "full" | "icon";

export interface LogoProps {
  variant?: LogoVariant;
  preset?: LogoPreset;
  href?: string | null;
  width?: number;
  height?: number;
  priority?: boolean;
  className?: string;
  imageClassName?: string;
}

const FULL_INTRINSIC = {
  src: "/images/rentde-logo.png",
  width: 637,
  height: 190,
};

const ICON_INTRINSIC = {
  src: "/images/rentde-icon.png",
  width: 196,
  height: 196,
};

const PRESET_CLASSES: Record<LogoPreset, Record<LogoVariant, string>> = {
  navbar: {
    full: "h-7 sm:h-8 md:h-[36px] lg:h-[40px] w-auto max-w-[112px] sm:max-w-[128px] md:max-w-[135px] lg:max-w-[150px]",
    icon: "h-8 w-8",
  },
  footer: {
    full: "h-[35px] md:h-[40px] lg:h-[45px] w-auto max-w-[125px] md:max-w-[145px] lg:max-w-[160px]",
    icon: "h-9 w-9",
  },
  auth: {
    full: "h-[36px] md:h-[42px] lg:h-[46px] w-auto max-w-[125px] md:max-w-[140px] lg:max-w-[155px]",
    icon: "h-10 w-10",
  },
  sidebar: {
    full: "h-[32px] md:h-[36px] lg:h-[40px] w-auto max-w-[115px] md:max-w-[135px] lg:max-w-[145px]",
    icon: "h-8 w-8",
  },
  "mobile-header": {
    full: "h-[28px] sm:h-[32px] w-auto max-w-[105px] sm:max-w-[120px]",
    icon: "h-7 w-7",
  },
  loading: {
    full: "h-9 sm:h-11 w-auto max-w-[145px] sm:max-w-[165px]",
    icon: "h-10 w-10",
  },
};

export function Logo({
  variant = "full",
  preset = "navbar",
  href = "/",
  width,
  height,
  priority = false,
  className,
  imageClassName,
}: LogoProps) {
  const asset = variant === "icon" ? ICON_INTRINSIC : FULL_INTRINSIC;
  const imgWidth = width ?? asset.width;
  const imgHeight = height ?? asset.height;

  const img = (
    <Image
      src={asset.src}
      alt="RENTDE"
      width={imgWidth}
      height={imgHeight}
      priority={priority}
      className={cn(
        "block shrink-0 select-none object-contain",
        PRESET_CLASSES[preset][variant],
        imageClassName
      )}
    />
  );

  if (!href) {
    return (
      <span className={cn("inline-flex items-center shrink-0", className)}>
        {img}
      </span>
    );
  }

  return (
    <Link
      href={href}
      aria-label="RENTDE Home"
      className={cn(
        "inline-flex items-center shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176B52]/30",
        className
      )}
    >
      {img}
    </Link>
  );
}
