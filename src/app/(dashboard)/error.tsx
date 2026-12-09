"use client";

import React from "react";
import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="rounded-lg border border-[#F3CFCF] bg-white p-6 text-center">
      <h2 className="text-base font-semibold text-[#171717]">
        Something went wrong loading this view
      </h2>
      <p className="mt-1 text-sm text-[#737373]">
        {error.message || "An unexpected error occurred."}
      </p>
      <div className="mt-4">
        <Button type="button" onClick={reset}>
          Try again
        </Button>
      </div>
    </div>
  );
}
