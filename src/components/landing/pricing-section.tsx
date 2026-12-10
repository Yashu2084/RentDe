import React from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { Reveal } from "@/components/ui/reveal";

const PLANS = [
  {
    name: "Starter",
    badge: "Early Access",
    description: "For individual landlords managing their initial rental units.",
    priceLabel: "Pricing Coming Soon",
    priceSubtext: "Create a workspace today while plans are finalized.",
    features: [
      "Basic property management",
      "Tenant records",
      "Rent payment tracking",
      "Payment receipts & history",
    ],
    ctaLabel: "Get Started",
    ctaHref: "/register",
    highlighted: false,
  },
  {
    name: "Professional",
    badge: "Growing Portfolios",
    description:
      "For landlords and managers scaling across multiple residential or commercial properties.",
    priceLabel: "Pricing Coming Soon",
    priceSubtext: "Full workspace access available during early access.",
    features: [
      "Multiple property management",
      "Advanced reporting & exports",
      "Rent revision tracking",
      "Notifications & reminders",
    ],
    ctaLabel: "Get Started",
    ctaHref: "/register",
    highlighted: true,
  },
  {
    name: "Enterprise",
    badge: "Custom Scale",
    description:
      "For professional property management businesses with larger portfolio requirements.",
    priceLabel: "Contact Team",
    priceSubtext: "Tailored onboarding for larger operational teams.",
    features: [
      "Larger portfolio requirements",
      "Advanced management capabilities",
      "Dedicated onboarding support",
      "Structured multi-property workflows",
    ],
    ctaLabel: "Contact Us",
    ctaHref: "/#contact",
    highlighted: false,
  },
];

export function PricingSection() {
  return (
    <section
      id="pricing"
      className="border-b border-[#EAEAEA] bg-[#F7F8F7] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#176B52]">
              Pricing
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#171717] sm:text-3xl">
              Simple plans designed to grow with your portfolio
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#737373] sm:text-base">
              Final subscription pricing is coming soon. Create your workspace
              now to explore RENTDE or reach out to our team for larger
              portfolios.
            </p>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {PLANS.map((plan, idx) => (
            <Reveal key={plan.name} delayMs={idx * 70}>
              <div
                className={`flex h-full flex-col justify-between rounded-xl border bg-white p-6 sm:p-7 transition-all duration-200 ${
                  plan.highlighted
                    ? "border-[#176B52] shadow-[0_12px_28px_-14px_rgba(23,107,82,0.22)]"
                    : "border-[#EAEAEA] shadow-subtle hover:border-[#D5DBD8]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-semibold text-[#171717]">
                      {plan.name}
                    </h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                        plan.highlighted
                          ? "bg-[#EAF3EF] text-[#176B52]"
                          : "bg-[#F7F8F7] text-[#737373]"
                      }`}
                    >
                      {plan.badge}
                    </span>
                  </div>

                  <p className="mt-2 text-sm text-[#737373]">
                    {plan.description}
                  </p>

                  <div className="mt-5 border-y border-[#EAEAEA] py-4">
                    <p className="text-xl font-semibold text-[#171717]">
                      {plan.priceLabel}
                    </p>
                    <p className="mt-1 text-xs text-[#737373]">
                      {plan.priceSubtext}
                    </p>
                  </div>

                  <ul className="mt-5 space-y-3 text-sm text-[#171717]">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check
                          className="mt-0.5 h-4 w-4 shrink-0 text-[#176B52]"
                          aria-hidden="true"
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-7">
                  <Link
                    href={plan.ctaHref}
                    className={`inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-md px-4 py-2.5 text-sm font-medium transition-colors ${
                      plan.highlighted
                        ? "bg-[#176B52] text-white hover:bg-[#125742]"
                        : "border border-[#EAEAEA] bg-white text-[#171717] hover:bg-[#F7F8F7]"
                    }`}
                  >
                    {plan.ctaLabel}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
