import React from "react";
import { Building2, LineChart, UserPlus } from "lucide-react";
import { Reveal } from "@/components/ui/reveal";

const STEPS = [
  {
    number: "01",
    title: "Add Your Properties",
    description:
      "Register your properties and organize your rental units.",
    icon: Building2,
  },
  {
    number: "02",
    title: "Add Your Tenants",
    description:
      "Maintain tenant details and assign them to properties.",
    icon: UserPlus,
  },
  {
    number: "03",
    title: "Track Everything",
    description:
      "Monitor rent, payments, outstanding balances and rental performance.",
    icon: LineChart,
  },
];

export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="border-b border-[#EAEAEA] bg-[#FFFFFF] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#176B52]">
              How It Works
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#171717] sm:text-3xl">
              Up and running in three simple steps
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#737373] sm:text-base">
              No complex onboarding or spreadsheet migrations required. Set up
              your workspace in minutes.
            </p>
          </div>
        </Reveal>

        {/* Horizontal timeline on desktop, vertical timeline on mobile */}
        <div className="relative mt-12">
          {/* Desktop horizontal connector */}
          <div
            aria-hidden="true"
            className="hidden lg:block absolute left-10 right-10 top-8 h-px bg-[#EAEAEA]"
          />

          <div className="relative grid gap-8 lg:grid-cols-3 lg:gap-8">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              return (
                <Reveal key={step.number} delayMs={idx * 90}>
                  <div className="relative flex gap-4 lg:flex-col lg:gap-0">
                    {/* Mobile vertical connector */}
                    {idx < STEPS.length - 1 ? (
                      <div
                        aria-hidden="true"
                        className="absolute left-6 top-14 bottom-[-2rem] w-px bg-[#EAEAEA] lg:hidden"
                      />
                    ) : null}

                    {/* Step Node */}
                    <div className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#EAEAEA] bg-white shadow-subtle lg:h-16 lg:w-16">
                      <Icon className="h-5 w-5 text-[#176B52] lg:h-6 lg:w-6" aria-hidden="true" />
                    </div>

                    {/* Step Content */}
                    <div className="lg:mt-6">
                      <span className="inline-block font-mono text-xs font-semibold tracking-wider text-[#176B52]">
                        {step.number}
                      </span>
                      <h3 className="mt-1 text-lg font-semibold text-[#171717]">
                        {step.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#737373]">
                        {step.description}
                      </p>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
