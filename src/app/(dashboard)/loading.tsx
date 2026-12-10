import React from "react";
import { Logo } from "@/components/brand/Logo";

export default function DashboardLoading() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between rounded-lg border border-[#EAEAEA] bg-white px-5 py-4">
        <div className="flex items-center gap-3">
          <Logo preset="loading" href={null} priority />
          <span className="text-xs font-medium text-[#737373]">
            Loading workspace...
          </span>
        </div>
        <div className="h-4 w-24 animate-pulse rounded bg-[#EAEAEA]" />
      </div>

      <div className="grid animate-pulse gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-24 rounded-lg border border-[#EAEAEA] bg-white"
          />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-lg border border-[#EAEAEA] bg-white" />
    </div>
  );
}
