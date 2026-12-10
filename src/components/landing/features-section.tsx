import React from "react";
import {
  BarChart3,
  BellRing,
  Building2,
  CalendarClock,
  FileSpreadsheet,
  ReceiptIndianRupee,
  TrendingUp,
  Users,
} from "lucide-react";
import { Reveal } from "@/components/ui/reveal";

export function FeaturesSection() {
  return (
    <section
      id="features"
      className="border-b border-[#EAEAEA] bg-[#F7F8F7] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#176B52]">
              Platform Capabilities
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#171717] sm:text-3xl">
              Every core tool for modern rental management
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#737373] sm:text-base">
              From organizing buildings and units to tracking partial rent
              payments, scheduling rent revisions, and exporting reports.
            </p>
          </div>
        </Reveal>

        {/* Balanced 6-column bento layout: 3+3, 2+2+2, 3+3 */}
        <div className="mt-12 grid gap-5 lg:grid-cols-6">
          {/* Feature 1 — Property Management */}
          <Reveal className="lg:col-span-3" delayMs={40}>
            <article className="group flex h-full flex-col justify-between rounded-xl border border-[#EAEAEA] bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D5DBD8] hover:shadow-[0_8px_24px_-12px_rgba(23,23,23,0.08)]">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF3EF] text-[#176B52]">
                    <Building2 className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="rounded-md border border-[#EAEAEA] bg-[#F7F8F7] px-2.5 py-0.5 text-[11px] font-medium text-[#737373]">
                    Properties & Units
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-semibold text-[#171717]">
                  Property Management
                </h3>
                <p className="mt-1.5 text-sm text-[#737373]">
                  Keep every building, apartment, and commercial space structured
                  with unit-level occupancy and rent defaults.
                </p>
                <ul className="mt-4 grid gap-2 text-xs text-[#171717] sm:grid-cols-2">
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#176B52]" />
                    Add and manage multiple properties
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#176B52]" />
                    Residential & commercial categories
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#176B52]" />
                    Track units and live occupancy
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#176B52]" />
                    View property-specific details
                  </li>
                </ul>
              </div>

              {/* Mini Property UI Preview */}
              <div className="mt-6 rounded-lg border border-[#EAEAEA] bg-[#F7F8F7] p-3.5">
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="rounded-md border border-[#EAEAEA] bg-white p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-[#171717]">
                        Green Residency
                      </span>
                      <span className="rounded bg-[#E9F5EE] px-1.5 py-0.5 text-[10px] font-medium text-[#1F7A4D]">
                        Residential
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] text-[#737373]">
                      8 of 8 units occupied · ₹1,76,000/mo
                    </p>
                  </div>
                  <div className="rounded-md border border-[#EAEAEA] bg-white p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-[#171717]">
                        Metro Commercial
                      </span>
                      <span className="rounded bg-[#EEF3F8] px-1.5 py-0.5 text-[10px] font-medium text-[#4778A8]">
                        Commercial
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] text-[#737373]">
                      6 of 8 units occupied · 2 vacant
                    </p>
                  </div>
                </div>
              </div>
            </article>
          </Reveal>

          {/* Feature 2 — Tenant Management */}
          <Reveal className="lg:col-span-3" delayMs={80}>
            <article className="group flex h-full flex-col justify-between rounded-xl border border-[#EAEAEA] bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D5DBD8] hover:shadow-[0_8px_24px_-12px_rgba(23,23,23,0.08)]">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#EEF3F8] text-[#4778A8]">
                    <Users className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="rounded-md border border-[#EAEAEA] bg-[#F7F8F7] px-2.5 py-0.5 text-[11px] font-medium text-[#737373]">
                    Tenant Lifecycle
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-semibold text-[#171717]">
                  Tenant Management
                </h3>
                <p className="mt-1.5 text-sm text-[#737373]">
                  Maintain complete tenant profiles and tenancy timelines from
                  move-in through notice period and move-out.
                </p>
                <ul className="mt-4 grid gap-2 text-xs text-[#171717] sm:grid-cols-2">
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#4778A8]" />
                    Maintain tenant profiles
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#4778A8]" />
                    Contact & tenancy information
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#4778A8]" />
                    Track move-in & move-out dates
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#4778A8]" />
                    View complete tenant history
                  </li>
                </ul>
              </div>

              {/* Mini Tenant Profile Preview */}
              <div className="mt-6 rounded-lg border border-[#EAEAEA] bg-[#F7F8F7] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#EAEAEA] bg-white px-3.5 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EAF3EF] text-xs font-semibold text-[#176B52]">
                      AM
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#171717]">
                        Arjun Mehta · Unit 204
                      </p>
                      <p className="text-[11px] text-[#737373]">
                        Moved in: 01 Apr 2025 · Deposit: ₹72,000
                      </p>
                    </div>
                  </div>
                  <span className="rounded border border-[#C9E6D5] bg-[#E9F5EE] px-2 py-0.5 text-[10px] font-medium text-[#1F7A4D]">
                    ACTIVE
                  </span>
                </div>
              </div>
            </article>
          </Reveal>

          {/* Feature 3 — Rent Tracking */}
          <Reveal className="lg:col-span-2" delayMs={60}>
            <article className="group flex h-full flex-col justify-between rounded-xl border border-[#EAEAEA] bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D5DBD8] hover:shadow-[0_8px_24px_-12px_rgba(23,23,23,0.08)]">
              <div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF3EF] text-[#176B52]">
                  <ReceiptIndianRupee className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-[#171717]">
                  Rent Tracking
                </h3>
                <p className="mt-1.5 text-sm text-[#737373]">
                  Record rent payments accurately with full support for partial
                  payments and overdue tracking.
                </p>
                <ul className="mt-4 space-y-1.5 text-xs text-[#171717]">
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#176B52]" />
                    Record rent payments & receipts
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#176B52]" />
                    Paid, partially paid & unpaid status
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#176B52]" />
                    Monitor overdue balances & history
                  </li>
                </ul>
              </div>

              <div className="mt-5 space-y-2 rounded-lg border border-[#EAEAEA] bg-[#F7F8F7] p-3">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-[#171717]">Unit 101</span>
                  <span className="rounded bg-[#E9F5EE] px-1.5 py-0.5 text-[10px] font-medium text-[#1F7A4D]">
                    PAID · ₹22,000
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-[#171717]">Unit 102</span>
                  <span className="rounded bg-[#FDF6E7] px-1.5 py-0.5 text-[10px] font-medium text-[#9C6514]">
                    PARTIAL · ₹8,500 due
                  </span>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-[#171717]">Unit 304</span>
                  <span className="rounded bg-[#FCEEEE] px-1.5 py-0.5 text-[10px] font-medium text-[#B83A3A]">
                    OVERDUE · ₹19,000
                  </span>
                </div>
              </div>
            </article>
          </Reveal>

          {/* Feature 4 — Rental Income Analytics */}
          <Reveal className="lg:col-span-2" delayMs={100}>
            <article className="group flex h-full flex-col justify-between rounded-xl border border-[#EAEAEA] bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D5DBD8] hover:shadow-[0_8px_24px_-12px_rgba(23,23,23,0.08)]">
              <div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#EEF3F8] text-[#4778A8]">
                  <BarChart3 className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-[#171717]">
                  Rental Income Analytics
                </h3>
                <p className="mt-1.5 text-sm text-[#737373]">
                  Track monthly rental income, compare property performance, and
                  spot outstanding balances early.
                </p>
                <ul className="mt-4 space-y-1.5 text-xs text-[#171717]">
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#4778A8]" />
                    Monthly income & collection trends
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#4778A8]" />
                    Compare property performance
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#4778A8]" />
                    Understand outstanding receivables
                  </li>
                </ul>
              </div>

              <div className="mt-5 rounded-lg border border-[#EAEAEA] bg-[#F7F8F7] p-3">
                <div className="flex items-center justify-between text-[11px] text-[#737373]">
                  <span>Collection Rate</span>
                  <span className="font-semibold text-[#176B52]">92.3%</span>
                </div>
                <div className="mt-2.5 flex h-12 items-end gap-1.5">
                  {[58, 66, 74, 70, 86, 92].map((h, i) => (
                    <div
                      key={i}
                      className="flex-1 rounded-t-sm bg-[#176B52]/85 transition-all group-hover:bg-[#176B52]"
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </div>
              </div>
            </article>
          </Reveal>

          {/* Feature 5 — Rent Revisions */}
          <Reveal className="lg:col-span-2" delayMs={140}>
            <article className="group flex h-full flex-col justify-between rounded-xl border border-[#EAEAEA] bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D5DBD8] hover:shadow-[0_8px_24px_-12px_rgba(23,23,23,0.08)]">
              <div>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF3EF] text-[#176B52]">
                  <TrendingUp className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-semibold text-[#171717]">
                  Rent Revisions
                </h3>
                <p className="mt-1.5 text-sm text-[#737373]">
                  Schedule rent increases or decreases with effective dates while
                  preserving historical rent records.
                </p>
                <ul className="mt-4 space-y-1.5 text-xs text-[#171717]">
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#176B52]" />
                    Schedule increases or decreases
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#176B52]" />
                    Maintain historical rent records
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#176B52]" />
                    Track upcoming effective dates
                  </li>
                </ul>
              </div>

              <div className="mt-5 rounded-lg border border-[#EAEAEA] bg-[#F7F8F7] p-3">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#737373]">Previous</span>
                  <span className="font-medium text-[#171717] tabular-nums">
                    ₹22,000
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px]">
                  <span className="text-[#737373]">Revised (+8%)</span>
                  <span className="font-semibold text-[#176B52] tabular-nums">
                    ₹23,760
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-1.5 border-t border-[#EAEAEA] pt-2 text-[10px] text-[#4778A8]">
                  <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Scheduled · Effective 01 Jan 2027</span>
                </div>
              </div>
            </article>
          </Reveal>

          {/* Feature 6 — Notifications */}
          <Reveal className="lg:col-span-3" delayMs={80}>
            <article className="group flex h-full flex-col justify-between rounded-xl border border-[#EAEAEA] bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D5DBD8] hover:shadow-[0_8px_24px_-12px_rgba(23,23,23,0.08)]">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#EEF3F8] text-[#4778A8]">
                    <BellRing className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="rounded-md border border-[#EAEAEA] bg-[#F7F8F7] px-2.5 py-0.5 text-[11px] font-medium text-[#737373]">
                    Automated Reminders
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-semibold text-[#171717]">
                  Notifications
                </h3>
                <p className="mt-1.5 text-sm text-[#737373]">
                  Stay ahead of upcoming due dates, overdue rent balances, and
                  expiring agreements with configurable message templates.
                </p>
                <ul className="mt-4 grid gap-2 text-xs text-[#171717] sm:grid-cols-2">
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#4778A8]" />
                    Upcoming & overdue rent alerts
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#4778A8]" />
                    Tenancy agreement expiry reminders
                  </li>
                  <li className="flex items-center gap-2 sm:col-span-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#4778A8]" />
                    Notify tenants across supported communication channels
                  </li>
                </ul>
              </div>

              <div className="mt-6 rounded-lg border border-[#EAEAEA] bg-[#F7F8F7] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#EAEAEA] bg-white px-3 py-2.5 text-xs">
                  <div>
                    <p className="font-semibold text-[#171717]">
                      Monthly Rent Due Reminder
                    </p>
                    <p className="text-[11px] text-[#737373]">
                      In-App · Email · WhatsApp & SMS templates
                    </p>
                  </div>
                  <span className="rounded border border-[#D0DFEE] bg-[#EEF3F8] px-2 py-0.5 text-[10px] font-medium text-[#4778A8]">
                    Template Ready
                  </span>
                </div>
              </div>
            </article>
          </Reveal>

          {/* Feature 7 — Reports */}
          <Reveal className="lg:col-span-3" delayMs={120}>
            <article className="group flex h-full flex-col justify-between rounded-xl border border-[#EAEAEA] bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D5DBD8] hover:shadow-[0_8px_24px_-12px_rgba(23,23,23,0.08)]">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF3EF] text-[#176B52]">
                    <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="rounded-md border border-[#EAEAEA] bg-[#F7F8F7] px-2.5 py-0.5 text-[11px] font-medium text-[#737373]">
                    Exports & Audits
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-semibold text-[#171717]">
                  Reports
                </h3>
                <p className="mt-1.5 text-sm text-[#737373]">
                  Generate clean rental income statements, outstanding rent
                  ledgers, and occupancy summaries ready to export.
                </p>
                <ul className="mt-4 grid gap-2 text-xs text-[#171717] sm:grid-cols-2">
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#176B52]" />
                    Generate rental income reports
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#176B52]" />
                    Review outstanding & overdue rent
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#176B52]" />
                    Monitor unit occupancy rates
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#176B52]" />
                    Export records in CSV, Excel & PDF
                  </li>
                </ul>
              </div>

              <div className="mt-6 rounded-lg border border-[#EAEAEA] bg-[#F7F8F7] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#EAEAEA] bg-white px-3 py-2.5">
                  <div>
                    <p className="text-xs font-semibold text-[#171717]">
                      Property-Wise Income Statement
                    </p>
                    <p className="text-[11px] text-[#737373]">
                      Filtered by date range & property
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold">
                    <span className="rounded border border-[#EAEAEA] bg-[#F7F8F7] px-2 py-0.5 text-[#171717]">
                      CSV
                    </span>
                    <span className="rounded border border-[#EAEAEA] bg-[#F7F8F7] px-2 py-0.5 text-[#176B52]">
                      XLSX
                    </span>
                    <span className="rounded border border-[#EAEAEA] bg-[#F7F8F7] px-2 py-0.5 text-[#4778A8]">
                      PDF
                    </span>
                  </div>
                </div>
              </div>
            </article>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
