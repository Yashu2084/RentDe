import React from "react";
import { Building2, CheckCircle2, Clock, IndianRupee, Users } from "lucide-react";

const MONTHLY_INCOME_BARS = [
  { month: "Jul", expected: 76, collected: 72, label: "₹2.90L" },
  { month: "Aug", expected: 80, collected: 77, label: "₹3.05L" },
  { month: "Sep", expected: 84, collected: 81, label: "₹3.18L" },
  { month: "Oct", expected: 88, collected: 85, label: "₹3.28L" },
  { month: "Nov", expected: 92, collected: 88, label: "₹3.35L" },
  { month: "Dec", expected: 95, collected: 90, label: "₹3.42L" },
];

const RECENT_PAYMENTS = [
  {
    tenant: "Arjun Mehta",
    unit: "Green Residency · 204",
    method: "UPI",
    amount: "₹24,000",
    status: "Paid",
    tone: "bg-[#E9F5EE] text-[#1F7A4D] border-[#C9E6D5]",
  },
  {
    tenant: "Priya Nair",
    unit: "Lakeview Suites · 102",
    method: "NEFT",
    amount: "₹18,500",
    status: "Partial",
    tone: "bg-[#FDF6E7] text-[#9C6514] border-[#F3DFB4]",
  },
  {
    tenant: "Karan Malhotra",
    unit: "Metro Commercial · 03",
    method: "Bank",
    amount: "₹42,000",
    status: "Paid",
    tone: "bg-[#E9F5EE] text-[#1F7A4D] border-[#C9E6D5]",
  },
];

const OCCUPANCY_ROWS = [
  { property: "Green Residency", occupied: "8/8 units", pct: 100 },
  { property: "Lakeview Suites", occupied: "7/8 units", pct: 88 },
  { property: "Metro Commercial", occupied: "6/8 units", pct: 75 },
];

export function HeroDashboardPreview() {
  return (
    <div className="relative w-full">
      <div className="overflow-hidden rounded-xl border border-[#EAEAEA] bg-white shadow-[0_12px_36px_-12px_rgba(23,23,23,0.1)]">
        {/* Window Top Chrome */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAEAEA] bg-[#F7F8F7] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-[#D9D9D9]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#D9D9D9]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#D9D9D9]" />
            </div>
            <span className="ml-1 text-xs font-semibold text-[#171717]">
              Owner Dashboard
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded border border-[#EAEAEA] bg-white px-2 py-0.5 text-[10px] font-medium text-[#737373]">
              Illustrative Sample Data
            </span>
          </div>
        </div>

        {/* Preview Content */}
        <div className="space-y-4 p-4 sm:p-5">
          {/* Top KPI Row */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-lg border border-[#EAEAEA] bg-white p-3">
              <div className="flex items-center justify-between text-[#737373]">
                <span className="text-[11px] font-medium">Rental Income</span>
                <IndianRupee className="h-3.5 w-3.5 text-[#176B52]" aria-hidden="true" />
              </div>
              <p className="mt-1.5 text-base font-semibold tabular-nums text-[#171717] sm:text-lg">
                ₹3,42,000
              </p>
              <p className="mt-0.5 text-[10px] font-medium text-[#176B52]">
                92.3% collected
              </p>
            </div>

            <div className="rounded-lg border border-[#EAEAEA] bg-white p-3">
              <div className="flex items-center justify-between text-[#737373]">
                <span className="text-[11px] font-medium">Properties</span>
                <Building2 className="h-3.5 w-3.5 text-[#4778A8]" aria-hidden="true" />
              </div>
              <p className="mt-1.5 text-base font-semibold tabular-nums text-[#171717] sm:text-lg">
                6
              </p>
              <p className="mt-0.5 text-[10px] text-[#737373]">24 total units</p>
            </div>

            <div className="rounded-lg border border-[#EAEAEA] bg-white p-3">
              <div className="flex items-center justify-between text-[#737373]">
                <span className="text-[11px] font-medium">Active Tenants</span>
                <Users className="h-3.5 w-3.5 text-[#176B52]" aria-hidden="true" />
              </div>
              <p className="mt-1.5 text-base font-semibold tabular-nums text-[#171717] sm:text-lg">
                21
              </p>
              <p className="mt-0.5 text-[10px] text-[#737373]">87.5% occupied</p>
            </div>

            <div className="rounded-lg border border-[#EAEAEA] bg-white p-3">
              <div className="flex items-center justify-between text-[#737373]">
                <span className="text-[11px] font-medium">Pending Rent</span>
                <Clock className="h-3.5 w-3.5 text-[#9C6514]" aria-hidden="true" />
              </div>
              <p className="mt-1.5 text-base font-semibold tabular-nums text-[#9C6514] sm:text-lg">
                ₹28,500
              </p>
              <p className="mt-0.5 text-[10px] text-[#737373]">3 open balances</p>
            </div>
          </div>

          {/* Monthly Income Chart */}
          <div className="rounded-lg border border-[#EAEAEA] bg-[#F7F8F7]/60 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[#171717]">
                  Monthly Rental Income
                </p>
                <p className="text-[11px] text-[#737373]">
                  Expected vs collected across active units
                </p>
              </div>
              <div className="flex items-center gap-3 text-[10px] font-medium text-[#737373]">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-sm bg-[#4778A8]" />
                  Expected
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-sm bg-[#176B52]" />
                  Collected
                </span>
              </div>
            </div>

            <div className="mt-4 grid h-28 grid-cols-6 items-end gap-2 sm:gap-3">
              {MONTHLY_INCOME_BARS.map((bar, idx) => (
                <div
                  key={bar.month}
                  className="flex h-full flex-col items-center justify-end gap-1"
                >
                  <div className="flex h-20 w-full items-end justify-center gap-1">
                    <div
                      style={{
                        height: `${bar.expected}%`,
                        animationDelay: `${idx * 60}ms`,
                      }}
                      title={`${bar.month} Expected`}
                      className="animate-bar-grow w-2.5 rounded-t-sm bg-[#4778A8]/80 sm:w-3"
                    />
                    <div
                      style={{
                        height: `${bar.collected}%`,
                        animationDelay: `${idx * 60 + 40}ms`,
                      }}
                      title={`${bar.month} Collected (${bar.label})`}
                      className="animate-bar-grow w-2.5 rounded-t-sm bg-[#176B52] sm:w-3"
                    />
                  </div>
                  <span className="text-[10px] font-medium text-[#737373]">
                    {bar.month}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Split: Recent Activity + Occupancy */}
          <div className="grid gap-3 sm:grid-cols-2">
            {/* Recent Payment Activity */}
            <div className="rounded-lg border border-[#EAEAEA] bg-white p-3.5">
              <div className="mb-2.5 flex items-center justify-between">
                <p className="text-xs font-semibold text-[#171717]">
                  Recent Payment Activity
                </p>
                <CheckCircle2 className="h-3.5 w-3.5 text-[#176B52]" aria-hidden="true" />
              </div>
              <div className="space-y-2.5">
                {RECENT_PAYMENTS.map((item) => (
                  <div
                    key={item.tenant}
                    className="flex items-center justify-between gap-2 border-b border-[#EAEAEA] pb-2 last:border-b-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-[#171717]">
                        {item.tenant}
                      </p>
                      <p className="truncate text-[10px] text-[#737373]">
                        {item.unit} · {item.method}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-xs font-semibold tabular-nums text-[#171717]">
                        {item.amount}
                      </p>
                      <span
                        className={`mt-0.5 inline-block rounded border px-1.5 py-0 text-[9px] font-medium ${item.tone}`}
                      >
                        {item.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Property Occupancy Indicators */}
            <div className="rounded-lg border border-[#EAEAEA] bg-white p-3.5">
              <div className="mb-2.5 flex items-center justify-between">
                <p className="text-xs font-semibold text-[#171717]">
                  Property Occupancy
                </p>
                <span className="text-[10px] font-semibold text-[#176B52]">
                  87.5% avg
                </span>
              </div>
              <div className="space-y-3">
                {OCCUPANCY_ROWS.map((row) => (
                  <div key={row.property} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="truncate font-medium text-[#171717]">
                        {row.property}
                      </span>
                      <span className="shrink-0 tabular-nums text-[#737373]">
                        {row.occupied}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F7F8F7]">
                      <div
                        className="h-full rounded-full bg-[#176B52] transition-all duration-500"
                        style={{ width: `${row.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
