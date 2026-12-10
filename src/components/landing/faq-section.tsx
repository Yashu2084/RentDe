"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Reveal } from "@/components/ui/reveal";

const FAQ_ITEMS = [
  {
    question: "What is RENTDE?",
    answer:
      "RENTDE is a centralized rental property management platform built for landlords and property managers to organize properties, units, tenant records, rent invoices, payments, rent revisions, and financial reports in one workspace.",
  },
  {
    question: "Who can use RENTDE?",
    answer:
      "RENTDE is designed for individual landlords managing a few apartments or houses as well as property managers overseeing multiple residential and commercial portfolios.",
  },
  {
    question: "Can I manage multiple properties?",
    answer:
      "Yes. You can register multiple residential or commercial properties, define individual rental units under each property, and filter your dashboard and reports across all properties or a specific building.",
  },
  {
    question: "Can I track partially paid rent?",
    answer:
      "Yes. When recording payments against a monthly rent invoice, RENTDE automatically updates the invoice status between Unpaid, Partially Paid, Overdue, and Paid while tracking the remaining outstanding balance.",
  },
  {
    question: "Can I record rent increases?",
    answer:
      "Yes. You can record immediate or scheduled rent increases and decreases by fixed amount or percentage, specify an effective date, and preserve historical rent revision records for each tenancy.",
  },
  {
    question: "Can I maintain tenant records?",
    answer:
      "Yes. RENTDE stores structured tenant profiles, contact information, security deposits, move-in and move-out dates, agreement details, and complete tenancy lifecycle history.",
  },
  {
    question: "Is my property data secure?",
    answer:
      "Each owner workspace is isolated on the server and database layer, protected by hashed passwords, HTTP-only session cookies, role-based permissions, and workspace audit logging.",
  },
  {
    question: "Can I download reports?",
    answer:
      "Yes. You can generate rental income, outstanding rent, overdue rent, occupancy, and expense reports and export them in CSV, Excel (XLSX), and PDF formats.",
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="faq"
      className="border-b border-[#EAEAEA] bg-[#FFFFFF] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="text-left sm:text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#176B52]">
              FAQ
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#171717] sm:text-3xl">
              Frequently asked questions
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#737373] sm:text-base">
              Clear answers about how RENTDE works for your rental portfolio.
            </p>
          </div>
        </Reveal>

        <div className="mt-10 divide-y divide-[#EAEAEA] rounded-xl border border-[#EAEAEA] bg-white">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            const panelId = `faq-panel-${idx}`;
            const buttonId = `faq-button-${idx}`;
            return (
              <div key={item.question} className="px-5 sm:px-6">
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="flex min-h-[56px] w-full items-center justify-between gap-4 py-4 text-left text-sm font-semibold text-[#171717] transition-colors hover:text-[#176B52] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176B52]/30 sm:text-base"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 shrink-0 text-[#737373] transition-transform duration-200",
                        isOpen ? "rotate-180 text-[#176B52]" : ""
                      )}
                      aria-hidden="true"
                    />
                  </button>
                </h3>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  className={cn(
                    "grid transition-all duration-200 ease-out",
                    isOpen
                      ? "grid-rows-[1fr] opacity-100 pb-5"
                      : "grid-rows-[0fr] opacity-0"
                  )}
                >
                  <div className="overflow-hidden">
                    <p className="text-sm leading-relaxed text-[#737373]">
                      {item.answer}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
