import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Layers } from "lucide-react";
import { HeroDashboardPreview } from "@/components/landing/dashboard-preview";
import { Reveal } from "@/components/ui/reveal";

export function HeroSection() {
  return (
    <section
      id="home"
      className="relative border-b border-[#EAEAEA] bg-gradient-to-b from-[#FFFFFF] via-[#FFFFFF] to-[#F7F8F7]/70"
    >
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-10 xl:gap-14">
          {/* Left Copy */}
          <div className="lg:col-span-5">
            <Reveal>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#C7E0D5] bg-[#EAF3EF] px-3 py-1 text-xs font-medium text-[#176B52]">
                <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Your Properties. Your Income. Under Control.</span>
              </div>

              <h1 className="mt-5 text-3xl font-semibold tracking-tight text-[#171717] sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
                Rental Property Management, Without the Chaos.
              </h1>

              <p className="mt-4 text-base leading-relaxed text-[#737373] sm:text-lg">
                Manage your properties, stay ahead of rent payments, track your
                income and keep every tenancy organized — all from one simple
                platform.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <Link
                  href="/register"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-[#176B52] px-5 py-2.5 text-sm font-medium text-white shadow-subtle transition-colors hover:bg-[#125742] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176B52]/40"
                >
                  Get Started Free
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/#features"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-[#EAEAEA] bg-white px-5 py-2.5 text-sm font-medium text-[#171717] transition-colors hover:bg-[#F7F8F7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176B52]/30"
                >
                  Explore Features
                </Link>
              </div>

              <div className="mt-6 flex items-start gap-2 border-t border-[#EAEAEA] pt-5 text-xs text-[#737373] sm:items-center sm:text-sm">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#176B52] sm:mt-0"
                  aria-hidden="true"
                />
                <span>
                  Everything you need to manage your rental portfolio in one
                  place.
                </span>
              </div>
            </Reveal>
          </div>

          {/* Right Product Preview */}
          <div className="min-w-0 lg:col-span-7">
            <Reveal delayMs={100}>
              <HeroDashboardPreview />
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
