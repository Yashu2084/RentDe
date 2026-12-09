import React from "react";

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="inline-flex items-center gap-2.5">
      <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#176B52] text-white shadow-subtle">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 10.5L12 4L20 10.5V19.5C20 20.0523 19.5523 20.5 19 20.5H5C4.44772 20.5 4 20.0523 4 19.5V10.5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M9.5 20.5V13.5H14.5V20.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {!compact ? (
        <div className="flex flex-col">
          <span className="text-sm font-bold tracking-tight text-[#171717] leading-none">
            RENTDE
          </span>
          <span className="text-[10px] font-medium text-[#737373] mt-0.5 leading-none">
            Property Workspace
          </span>
        </div>
      ) : null}
    </div>
  );
}
