import React from "react";
import {
  ClipboardCheck,
  Eye,
  FolderKanban,
  LineChart,
} from "lucide-react";
import { Reveal } from "@/components/ui/reveal";

const VALUE_PILLARS = [
  {
    icon: ClipboardCheck,
    title: "Less manual tracking",
    description:
      "Leave behind scattered spreadsheets, paper registers, and manual follow-ups with structured property and payment records.",
    accent: "text-[#176B52] bg-[#EAF3EF]",
  },
  {
    icon: Eye,
    title: "Better rent visibility",
    description:
      "See expected rent, completed payments, partial balances, and overdue invoices across every unit in real time.",
    accent: "text-[#4778A8] bg-[#EEF3F8]",
  },
  {
    icon: FolderKanban,
    title: "Organized tenant records",
    description:
      "Keep tenant profiles, contact information, security deposits, move-in dates, and tenancy history cleanly connected.",
    accent: "text-[#176B52] bg-[#EAF3EF]",
  },
  {
    icon: LineChart,
    title: "Clear property performance",
    description:
      "Understand unit occupancy, monthly collection trends, and property-wise income without building custom formulas.",
    accent: "text-[#4778A8] bg-[#EEF3F8]",
  },
];

export function ValueSection() {
  return (
    <section className="border-b border-[#EAEAEA] bg-[#FFFFFF] py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#176B52]">
              Built for Clarity
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#171717] sm:text-3xl">
              Everything about your rentals. Finally in one place.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#737373] sm:text-base">
              Purpose-built for property owners and managers who want reliable
              records, clean financial visibility, and zero administrative clutter.
            </p>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {VALUE_PILLARS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Reveal key={item.title} delayMs={idx * 60}>
                <div className="h-full rounded-xl border border-[#EAEAEA] bg-[#F7F8F7]/60 p-6 transition-all duration-200 hover:border-[#D5D8D5] hover:bg-white hover:shadow-subtle">
                  <div
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${item.accent}`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-[#171717]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#737373]">
                    {item.description}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
