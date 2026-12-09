import React from "react";

export default function DashboardLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 w-56 rounded-md bg-[#EAEAEA]" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-24 rounded-lg border border-[#EAEAEA] bg-white"
          />
        ))}
      </div>
      <div className="h-72 rounded-lg border border-[#EAEAEA] bg-white" />
    </div>
  );
}
