import React from "react";
import { Logo, type LogoPreset, type LogoVariant } from "@/components/brand/Logo";

export function BrandLogo({
  compact = false,
  preset = "navbar",
  href = null,
  className,
}: {
  compact?: boolean;
  subtitle?: string | null;
  preset?: LogoPreset;
  href?: string | null;
  className?: string;
}) {
  const variant: LogoVariant = compact ? "icon" : "full";
  return (
    <Logo
      variant={variant}
      preset={preset}
      href={href}
      className={className}
    />
  );
}
