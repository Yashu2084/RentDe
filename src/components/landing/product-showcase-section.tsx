"use client";

import React, { useState } from "react";
import {
  BarChart3,
  Building2,
  LayoutDashboard,
  ReceiptIndianRupee,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Reveal } from "@/components/ui/reveal";

type ShowcaseTabId =
  | "dashboard"
  | "properties"
  | "tenants"
  | "collection"
  | "analytics";

const TABS: Array<{
  id: ShowcaseTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  caption: string;
}> = [
  {
    id: "dashboard",
    label: "Owner Dashboard",
    icon: LayoutDashboard,
    caption:
      "Track expected rent, collected payments, pending balances, and occupancy across your entire portfolio.",
  },
  {
    id: "properties",
    label: "Property Management",
    icon: Building2,
    caption:
      "Organize residential and commercial properties with unit-level status, default rent, and occupancy ratios.",
  },
  {
    id: "tenants",
    label: "Tenant Records",
    icon: Users,
    caption:
      "View active, upcoming, and notice-period tenancies with contact numbers, deposits, and unit assignments.",
  },
  {
    id: "collection",
    label: "Rent Collection",
    icon: ReceiptIndianRupee,
    caption:
      "Monitor monthly invoices across Paid, Partially Paid, and Overdue states with traceable payment receipts.",
  },
  {
    id: "analytics",
    label: "Income Analytics",
    icon: BarChart3,
    caption:
      "Compare property-wise revenue and collection efficiency across billing months.",
  },
];

export function ProductShowcaseSection() {
  const [activeTab, setActiveTab] = useState<ShowcaseTabId>("dashboard");
  const currentTab = TABS.find((t) => t.id === activeTab) ?? TABS[0];

  return (
    <section
      id="showcase"
      className="border-b border-[#EAEAEA] bg-[#F7F8F7] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#176B52]">
                Product Preview
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#171717] sm:text-3xl">
                Your entire rental portfolio. One clear view.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#737373] sm:text-base">
                Explore how RENTDE brings properties, tenants, rent invoices,
                and income analytics together in a single calm interface.
              </p>
            </div>
            <span className="inline-flex w-fit items-center rounded-md border border-[#EAEAEA] bg-white px-3 py-1 text-xs font-medium text-[#737373]">
              Sample Workspace View
            </span>
          </div>
        </Reveal>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Product workspace views"
          className="mt-8 flex flex-wrap gap-2"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                id={`showcase-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls="showcase-tabpanel"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-all sm:text-sm",
                  isActive
                    ? "border-[#176B52] bg-[#176B52] text-white shadow-subtle"
                    : "border-[#EAEAEA] bg-white text-[#171717] hover:bg-[#F7F8F7]"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Showcase Frame */}
        <div
          id="showcase-tabpanel"
          role="tabpanel"
          aria-labelledby={`showcase-tab-${activeTab}`}
          className="mt-5 overflow-hidden rounded-xl border border-[#EAEAEA] bg-white shadow-[0_10px_30px_-14px_rgba(23,23,23,0.1)]"
        >
          {/* Sub-header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAEAEA] bg-[#F7F8F7] px-5 py-3">
            <p className="text-xs font-medium text-[#171717]">
              {currentTab.caption}
            </p>
            <span className="text-[11px] font-medium text-[#737373]">
              Illustrative Data
            </span>
          </div>

          <div className="p-4 sm:p-6">
            {activeTab === "dashboard" ? <DashboardTabView /> : null}
            {activeTab === "properties" ? <PropertiesTabView /> : null}
            {activeTab === "tenants" ? <TenantsTabView /> : null}
            {activeTab === "collection" ? <CollectionTabView /> : null}
            {activeTab === "analytics" ? <AnalyticsTabView /> : null}
          </div>
        </div>
      </div>
    </section>
  );
}

function DashboardTabView() {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-lg border border-[#EAEAEA] bg-white p-4">
          <p className="text-xs text-[#737373]">Expected Rent</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-[#171717]">
            ₹3,70,500
          </p>
          <p className="mt-1 text-[11px] text-[#737373]">Current month</p>
        </div>
        <div className="rounded-lg border border-[#EAEAEA] bg-white p-4">
          <p className="text-xs text-[#737373]">Rent Collected</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-[#176B52]">
            ₹3,42,000
          </p>
          <p className="mt-1 text-[11px] text-[#176B52]">92.3% collected</p>
        </div>
        <div className="rounded-lg border border-[#EAEAEA] bg-white p-4">
          <p className="text-xs text-[#737373]">Pending Rent</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-[#9C6514]">
            ₹28,500
          </p>
          <p className="mt-1 text-[11px] text-[#737373]">3 open invoices</p>
        </div>
        <div className="rounded-lg border border-[#EAEAEA] bg-white p-4">
          <p className="text-xs text-[#737373]">Portfolio Occupancy</p>
          <p className="mt-1 text-xl font-semibold tabular-nums text-[#171717]">
            21 / 24
          </p>
          <p className="mt-1 text-[11px] text-[#4778A8]">87.5% occupied</p>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-[#EAEAEA] bg-[#F7F8F7]/60 p-4">
          <p className="text-xs font-semibold text-[#171717]">
            Overdue & Due Soon
          </p>
          <div className="mt-3 space-y-2.5 text-xs">
            <div className="flex items-center justify-between rounded-md border border-[#EAEAEA] bg-white px-3 py-2.5">
              <div>
                <p className="font-semibold text-[#171717]">Rohan Deshmukh</p>
                <p className="text-[11px] text-[#737373]">
                  Metro Commercial · Unit 05 · Due 05 Dec
                </p>
              </div>
              <span className="font-semibold tabular-nums text-[#B83A3A]">
                ₹19,000
              </span>
            </div>
            <div className="flex items-center justify-between rounded-md border border-[#EAEAEA] bg-white px-3 py-2.5">
              <div>
                <p className="font-semibold text-[#171717]">Priya Nair</p>
                <p className="text-[11px] text-[#737373]">
                  Lakeview Suites · Unit 102 · Partial balance
                </p>
              </div>
              <span className="font-semibold tabular-nums text-[#9C6514]">
                ₹9,500
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-[#EAEAEA] bg-[#F7F8F7]/60 p-4">
          <p className="text-xs font-semibold text-[#171717]">
            Upcoming Tenancy Milestones
          </p>
          <div className="mt-3 space-y-2.5 text-xs">
            <div className="flex items-center justify-between rounded-md border border-[#EAEAEA] bg-white px-3 py-2.5">
              <div>
                <p className="font-semibold text-[#171717]">
                  Neha Kulkarni (Move-In)
                </p>
                <p className="text-[11px] text-[#737373]">
                  Lakeview Suites · Unit 201
                </p>
              </div>
              <span className="rounded border border-[#D0DFEE] bg-[#EEF3F8] px-2 py-0.5 text-[10px] font-medium text-[#4778A8]">
                15 Dec 2026
              </span>
            </div>
            <div className="flex items-center justify-between rounded-md border border-[#EAEAEA] bg-white px-3 py-2.5">
              <div>
                <p className="font-semibold text-[#171717]">
                  Rent Revision Scheduled
                </p>
                <p className="text-[11px] text-[#737373]">
                  Green Residency · Unit 104 (+6%)
                </p>
              </div>
              <span className="rounded border border-[#C7E0D5] bg-[#EAF3EF] px-2 py-0.5 text-[10px] font-medium text-[#176B52]">
                01 Jan 2027
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PropertiesTabView() {
  const properties = [
    {
      name: "Green Residency",
      location: "Indiranagar, Bengaluru",
      type: "Residential Building",
      units: "8 / 8 occupied",
      expected: "₹1,76,000",
      outstanding: "₹0",
    },
    {
      name: "Lakeview Suites",
      location: "HSR Layout, Bengaluru",
      type: "Apartment Units",
      units: "7 / 8 occupied",
      expected: "₹1,12,500",
      outstanding: "₹9,500",
    },
    {
      name: "Metro Commercial",
      location: "Koramangala, Bengaluru",
      type: "Commercial Shops",
      units: "6 / 8 occupied",
      expected: "₹82,000",
      outstanding: "₹19,000",
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {properties.map((p) => (
        <div
          key={p.name}
          className="rounded-lg border border-[#EAEAEA] bg-white p-4"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h4 className="text-sm font-semibold text-[#171717]">{p.name}</h4>
              <p className="text-xs text-[#737373]">{p.location}</p>
            </div>
            <span className="rounded border border-[#EAEAEA] bg-[#F7F8F7] px-2 py-0.5 text-[10px] font-medium text-[#737373]">
              {p.type}
            </span>
          </div>
          <div className="mt-4 space-y-2 border-t border-[#EAEAEA] pt-3 text-xs">
            <div className="flex justify-between">
              <span className="text-[#737373]">Occupancy</span>
              <span className="font-medium text-[#171717]">{p.units}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#737373]">Monthly Rent</span>
              <span className="font-semibold tabular-nums text-[#176B52]">
                {p.expected}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#737373]">Outstanding</span>
              <span className="font-medium tabular-nums text-[#171717]">
                {p.outstanding}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function TenantsTabView() {
  const tenants = [
    {
      name: "Arjun Mehta",
      unit: "Green Residency · 204",
      moveIn: "01 Apr 2025",
      rent: "₹24,000",
      status: "ACTIVE",
      tone: "border-[#C9E6D5] bg-[#E9F5EE] text-[#1F7A4D]",
    },
    {
      name: "Priya Nair",
      unit: "Lakeview Suites · 102",
      moveIn: "15 Jul 2025",
      rent: "₹18,500",
      status: "ACTIVE",
      tone: "border-[#C9E6D5] bg-[#E9F5EE] text-[#1F7A4D]",
    },
    {
      name: "Neha Kulkarni",
      unit: "Lakeview Suites · 201",
      moveIn: "15 Dec 2026",
      rent: "₹21,000",
      status: "UPCOMING",
      tone: "border-[#D0DFEE] bg-[#EEF3F8] text-[#4778A8]",
    },
    {
      name: "Siddharth Rao",
      unit: "Green Residency · 103",
      moveIn: "01 Feb 2024",
      rent: "₹22,500",
      status: "NOTICE_GIVEN",
      tone: "border-[#F3DFB4] bg-[#FDF6E7] text-[#9C6514]",
    },
  ];

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[540px] text-left text-xs">
        <thead>
          <tr className="border-b border-[#EAEAEA] text-[#737373]">
            <th className="pb-2.5 font-medium">Tenant</th>
            <th className="pb-2.5 font-medium">Property & Unit</th>
            <th className="pb-2.5 font-medium">Move-In Date</th>
            <th className="pb-2.5 font-medium">Monthly Rent</th>
            <th className="pb-2.5 text-right font-medium">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#EAEAEA]">
          {tenants.map((t) => (
            <tr key={t.name}>
              <td className="py-3 font-semibold text-[#171717]">{t.name}</td>
              <td className="py-3 text-[#737373]">{t.unit}</td>
              <td className="py-3 text-[#737373]">{t.moveIn}</td>
              <td className="py-3 font-medium tabular-nums text-[#171717]">
                {t.rent}
              </td>
              <td className="py-3 text-right">
                <span
                  className={`inline-flex rounded border px-2 py-0.5 text-[10px] font-medium ${t.tone}`}
                >
                  {t.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CollectionTabView() {
  const invoices = [
    {
      receipt: "INV-2026-12-001",
      tenant: "Arjun Mehta",
      due: "₹24,000",
      paid: "₹24,000",
      balance: "₹0",
      status: "PAID",
      tone: "border-[#C9E6D5] bg-[#E9F5EE] text-[#1F7A4D]",
    },
    {
      receipt: "INV-2026-12-002",
      tenant: "Priya Nair",
      due: "₹18,500",
      paid: "₹9,000",
      balance: "₹9,500",
      status: "PARTIALLY_PAID",
      tone: "border-[#F3DFB4] bg-[#FDF6E7] text-[#9C6514]",
    },
    {
      receipt: "INV-2026-12-003",
      tenant: "Karan Malhotra",
      due: "₹42,000",
      paid: "₹42,000",
      balance: "₹0",
      status: "PAID",
      tone: "border-[#C9E6D5] bg-[#E9F5EE] text-[#1F7A4D]",
    },
    {
      receipt: "INV-2026-12-004",
      tenant: "Rohan Deshmukh",
      due: "₹19,000",
      paid: "₹0",
      balance: "₹19,000",
      status: "OVERDUE",
      tone: "border-[#F3CFCF] bg-[#FCEEEE] text-[#B83A3A]",
    },
  ];

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[580px] text-left text-xs">
        <thead>
          <tr className="border-b border-[#EAEAEA] text-[#737373]">
            <th className="pb-2.5 font-medium">Invoice</th>
            <th className="pb-2.5 font-medium">Tenant</th>
            <th className="pb-2.5 font-medium">Billed</th>
            <th className="pb-2.5 font-medium">Collected</th>
            <th className="pb-2.5 font-medium">Balance</th>
            <th className="pb-2.5 text-right font-medium">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#EAEAEA]">
          {invoices.map((inv) => (
            <tr key={inv.receipt}>
              <td className="py-3 font-mono text-[11px] text-[#737373]">
                {inv.receipt}
              </td>
              <td className="py-3 font-semibold text-[#171717]">{inv.tenant}</td>
              <td className="py-3 tabular-nums text-[#171717]">{inv.due}</td>
              <td className="py-3 tabular-nums text-[#176B52]">{inv.paid}</td>
              <td className="py-3 font-medium tabular-nums text-[#171717]">
                {inv.balance}
              </td>
              <td className="py-3 text-right">
                <span
                  className={`inline-flex rounded border px-2 py-0.5 text-[10px] font-medium ${inv.tone}`}
                >
                  {inv.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AnalyticsTabView() {
  const rows = [
    { name: "Green Residency", collected: "₹1,76,000", pct: 100 },
    { name: "Lakeview Suites", collected: "₹1,03,000", pct: 91 },
    { name: "Metro Commercial", collected: "₹63,000", pct: 77 },
  ];

  return (
    <div className="grid gap-5 md:grid-cols-2">
      <div className="rounded-lg border border-[#EAEAEA] bg-white p-4">
        <p className="text-xs font-semibold text-[#171717]">
          Property-Wise Collection Performance
        </p>
        <div className="mt-4 space-y-4">
          {rows.map((r) => (
            <div key={r.name} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[#171717]">{r.name}</span>
                <span className="tabular-nums text-[#737373]">
                  {r.collected} ({r.pct}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#F7F8F7]">
                <div
                  className="h-full rounded-full bg-[#176B52]"
                  style={{ width: `${r.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-[#EAEAEA] bg-[#F7F8F7]/60 p-4 flex flex-col justify-between">
        <div>
          <p className="text-xs font-semibold text-[#171717]">
            6-Month Collection Summary
          </p>
          <p className="mt-1 text-xs text-[#737373]">
            Consistent visibility across expected vs received rent
          </p>
        </div>
        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-md border border-[#EAEAEA] bg-white p-3">
            <p className="text-[11px] text-[#737373]">Avg Collection</p>
            <p className="mt-1 text-base font-semibold tabular-nums text-[#176B52]">
              92.3%
            </p>
          </div>
          <div className="rounded-md border border-[#EAEAEA] bg-white p-3">
            <p className="text-[11px] text-[#737373]">On-Time Rate</p>
            <p className="mt-1 text-base font-semibold tabular-nums text-[#4778A8]">
              88.0%
            </p>
          </div>
          <div className="rounded-md border border-[#EAEAEA] bg-white p-3">
            <p className="text-[11px] text-[#737373]">Open Dues</p>
            <p className="mt-1 text-base font-semibold tabular-nums text-[#9C6514]">
              ₹28,500
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
