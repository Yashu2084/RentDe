import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/ui/reveal";

export function FinalCtaSection() {
  return (
    <section className="border-b border-[#EAEAEA] bg-[#FFFFFF] py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="rounded-2xl border border-[#EAEAEA] bg-[#F7F8F7] px-6 py-12 text-center sm:px-12 sm:py-16">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#176B52]">
              Get Started
            </p>
            <h2 className="mx-auto mt-3 max-w-2xl text-2xl font-semibold tracking-tight text-[#171717] sm:text-4xl">
              Take control of your rental business.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#737373] sm:text-base">
              Spend less time managing records and more time growing your
              property portfolio.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md bg-[#176B52] px-6 py-2.5 text-sm font-medium text-white shadow-subtle transition-colors hover:bg-[#125742] sm:w-auto"
              >
                Get Started with RENTDE
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-md border border-[#EAEAEA] bg-white px-6 py-2.5 text-sm font-medium text-[#171717] transition-colors hover:bg-[#F7F8F7] sm:w-auto"
              >
                Sign In
              </Link>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
