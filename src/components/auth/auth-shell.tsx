import React from "react";
import Link from "next/link";
import { ArrowLeft, Building2, CheckCircle2, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";

interface AuthShellProps {
  title: string;
  description: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const HIGHLIGHTS = [
  {
    icon: Building2,
    text: "Organize residential and commercial properties with unit-level occupancy.",
  },
  {
    icon: CheckCircle2,
    text: "Track paid, partially paid, and overdue rent with downloadable receipts.",
  },
  {
    icon: ShieldCheck,
    text: "Isolated owner workspaces with audit logging and secure sessions.",
  },
];

export function AuthShell({
  title,
  description,
  children,
  footer,
}: AuthShellProps) {
  return (
    <div className="min-h-screen bg-[#F7F8F7] text-[#171717] lg:grid lg:grid-cols-12">
      {/* Left Brand Panel (Desktop) */}
      <aside className="hidden lg:col-span-5 lg:flex lg:flex-col lg:justify-between border-r border-[#EAEAEA] bg-white p-10 xl:p-14">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#737373] transition-colors hover:text-[#171717]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to home
          </Link>

          <div className="mt-8">
            <Link href="/" className="inline-block">
              <BrandLogo subtitle="Your Properties. Your Income. Under Control." />
            </Link>
          </div>

          <h2 className="mt-8 text-2xl font-semibold tracking-tight text-[#171717]">
            Rental property management, without the chaos.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#737373]">
            Manage your properties, stay ahead of rent payments, track your
            income, and keep every tenancy organized from one workspace.
          </p>

          <ul className="mt-8 space-y-4">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.text} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#EAF3EF] text-[#176B52]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-sm leading-relaxed text-[#171717]">
                    {item.text}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <p className="text-xs text-[#737373]">
          © {new Date().getFullYear()} RENTDE · Property Management Workspace
        </p>
      </aside>

      {/* Right Form Container */}
      <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10 sm:px-6 lg:col-span-7 lg:py-12">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <Link href="/">
              <BrandLogo subtitle="Property Management" />
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#737373] hover:text-[#171717]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Home
            </Link>
          </div>

          <div className="rounded-xl border border-[#EAEAEA] bg-white p-6 shadow-subtle sm:p-8">
            <div className="mb-6">
              <h1 className="text-xl font-semibold tracking-tight text-[#171717]">
                {title}
              </h1>
              <p className="mt-1.5 text-sm text-[#737373]">{description}</p>
            </div>

            {children}

            {footer ? (
              <div className="mt-6 border-t border-[#EAEAEA] pt-5 text-center text-xs text-[#737373]">
                {footer}
              </div>
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}
