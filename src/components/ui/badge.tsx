import * as React from "react";
import { cn } from "@/lib/utils/cn";

export type BadgeTone =
  | "neutral"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "primary";

const TONE_MAP: Record<BadgeTone, string> = {
  neutral: "bg-[#F7F8F7] text-[#737373] border-[#EAEAEA]",
  success: "bg-[#E9F5EE] text-[#1F7A4D] border-[#C9E6D5]",
  warning: "bg-[#FDF6E7] text-[#9C6514] border-[#F3DFB4]",
  danger: "bg-[#FCEEEE] text-[#B83A3A] border-[#F3CFCF]",
  info: "bg-[#EEF3F8] text-[#4778A8] border-[#D0DFEE]",
  primary: "bg-[#EAF3EF] text-[#176B52] border-[#C7E0D5]",
};

export function Badge({
  tone = "neutral",
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium",
        TONE_MAP[tone],
        className
      )}
      {...props}
    />
  );
}

export function getStatusTone(status: string): BadgeTone {
  switch (status) {
    case "PAID":
    case "OCCUPIED":
    case "ACTIVE":
    case "COMPLETED":
    case "DELIVERED":
    case "SENT":
    case "RESOLVED":
    case "CLOSED":
    case "SUCCEEDED":
    case "HELD":
    case "REFUNDED":
    case "APPLIED":
      return "success";
    case "PARTIALLY_PAID":
    case "NOTICE_GIVEN":
    case "VACATING":
    case "MAINTENANCE":
    case "IN_PROGRESS":
    case "WAITING":
    case "EXPIRING_SOON":
    case "PENDING":
    case "SCHEDULED":
    case "PARTIALLY_REFUNDED":
      return "warning";
    case "OVERDUE":
    case "UNPAID":
    case "FAILED":
    case "REVERSED":
    case "EXPIRED":
    case "URGENT":
    case "HIGH":
    case "FORFEITED":
      return "danger";
    case "UPCOMING":
    case "OPEN":
      return "info";
    default:
      return "neutral";
  }
}
