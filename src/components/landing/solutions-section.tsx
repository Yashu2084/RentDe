import React from "react";
import { Building2, Check, Home } from "lucide-react";
import { Reveal } from "@/components/ui/reveal";

export function SolutionsSection() {
  return (
    <section
      id="solutions"
      className="border-b border-[#EAEAEA] bg-[#FFFFFF] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#176B52]">
              Who Is RENTDE For?
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#171717] sm:text-3xl">
              Designed for owners and teams managing rental income
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#737373] sm:text-base">
              Whether you oversee a handful of residential apartments or manage
              multiple commercial and residential buildings, RENTDE adapts to
              your portfolio.
            </p>
          </div>
        </Reveal>

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {/* Individual Landlords */}
          <Reveal delayMs={40}>
            <div className="flex h-full flex-col justify-between rounded-xl border border-[#EAEAEA] bg-[#F7F8F7]/60 p-6 sm:p-8">
              <div>
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[#EAF3EF] text-[#176B52]">
                  <Home className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-5 text-xl font-semibold text-[#171717]">
                  Individual Landlords
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#737373]">
                  Manage a few rental properties without spreadsheets, confusion
                  or manual tracking.
                </p>

                <ul className="mt-5 space-y-2.5 text-sm text-[#171717]">
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#176B52]" aria-hidden="true" />
                    <span>Clear record of every tenant, deposit, and rent due date</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#176B52]" aria-hidden="true" />
                    <span>Simple payment logging with partial payment support</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#176B52]" aria-hidden="true" />
                    <span>Instant receipts and clean monthly income summaries</span>
                  </li>
                </ul>
              </div>

              {/* Mini Preview */}
              <div className="mt-7 rounded-lg border border-[#EAEAEA] bg-white p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#171717]">
                    My Rentals · 3 Units
                  </span>
                  <span className="rounded bg-[#E9F5EE] px-2 py-0.5 text-[10px] font-medium text-[#1F7A4D]">
                    100% Occupied
                  </span>
                </div>
                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between rounded bg-[#F7F8F7] px-3 py-2">
                    <span className="text-[#171717]">Flat 1A · R. Verma</span>
                    <span className="font-medium text-[#176B52]">Paid · ₹22,000</span>
                  </div>
                  <div className="flex items-center justify-between rounded bg-[#F7F8F7] px-3 py-2">
                    <span className="text-[#171717]">Flat 1B · S. Iyer</span>
                    <span className="font-medium text-[#176B52]">Paid · ₹22,000</span>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>

          {/* Property Managers */}
          <Reveal delayMs={100}>
            <div className="flex h-full flex-col justify-between rounded-xl border border-[#EAEAEA] bg-[#F7F8F7]/60 p-6 sm:p-8">
              <div>
                <div className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[#EEF3F8] text-[#4778A8]">
                  <Building2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-5 text-xl font-semibold text-[#171717]">
                  Property Managers
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#737373]">
                  Keep multiple properties, tenants and rental collections
                  organized from one centralized workspace.
                </p>

                <ul className="mt-5 space-y-2.5 text-sm text-[#171717]">
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#4778A8]" aria-hidden="true" />
                    <span>Unified multi-property filtering and unit occupancy tracking</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#4778A8]" aria-hidden="true" />
                    <span>Scheduled rent revisions, notice tracking, and audit logs</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#4778A8]" aria-hidden="true" />
                    <span>Exportable CSV, Excel, and PDF portfolio reports</span>
                  </li>
                </ul>
              </div>

              {/* Mini Preview */}
              <div className="mt-7 rounded-lg border border-[#EAEAEA] bg-white p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#171717]">
                    Portfolio Filter · All Buildings
                  </span>
                  <span className="rounded bg-[#EEF3F8] px-2 py-0.5 text-[10px] font-medium text-[#4778A8]">
                    6 Properties
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded bg-[#F7F8F7] p-2.5">
                    <p className="text-[10px] text-[#737373]">Collected</p>
                    <p className="mt-0.5 font-semibold tabular-nums text-[#176B52]">
                      92.3%
                    </p>
                  </div>
                  <div className="rounded bg-[#F7F8F7] p-2.5">
                    <p className="text-[10px] text-[#737373]">Open Dues</p>
                    <p className="mt-0.5 font-semibold tabular-nums text-[#9C6514]">
                      3 Units
                    </p>
                  </div>
                  <div className="rounded bg-[#F7F8F7] p-2.5">
                    <p className="text-[10px] text-[#737373]">Expiring</p>
                    <p className="mt-0.5 font-semibold tabular-nums text-[#4778A8]">
                      2 Leases
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
