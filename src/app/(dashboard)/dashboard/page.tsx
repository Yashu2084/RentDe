import React from "react";
import Link from "next/link";
import { Plus, AlertCircle, CalendarClock, ArrowRight } from "lucide-react";
import { requirePageAuth } from "@/lib/auth";
import {
  getOwnerDashboardData,
  globalWorkspaceSearch,
  type DashboardRangeKey,
} from "@/services/dashboard.service";
import { formatINR } from "@/lib/utils/money";
import { formatDateIN, formatDateTimeIN } from "@/lib/utils/date";
import { PageHeader } from "@/components/ui/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, getStatusTone } from "@/components/ui/badge";
import { DashboardCharts } from "@/components/charts/dashboard-charts";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{
    range?: string;
    propertyId?: string;
    from?: string;
    to?: string;
    q?: string;
  }>;
}) {
  const ctx = await requirePageAuth();
  const sp = await searchParams;
  const range = (sp.range as DashboardRangeKey) || "current_month";

  const [data, searchResults] = await Promise.all([
    getOwnerDashboardData(ctx.organization.id, {
      range,
      propertyId: sp.propertyId,
      from: sp.from,
      to: sp.to,
    }),
    sp.q ? globalWorkspaceSearch(ctx.organization.id, sp.q) : Promise.resolve(null),
  ]);

  const { kpis, charts, sections, propertiesList, rangeLabel } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Owner Dashboard"
        description={`${ctx.organization.name} · ${rangeLabel}`}
        actions={
          <>
            <Link
              href="/properties/new"
              className="inline-flex items-center gap-1.5 rounded-md border border-[#EAEAEA] bg-white px-3.5 py-2 text-sm font-medium text-[#171717] hover:bg-[#F7F8F7]"
            >
              <Plus className="h-4 w-4" />
              Add Property
            </Link>
            <Link
              href="/payments/new"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#176B52] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#125742]"
            >
              <Plus className="h-4 w-4" />
              Record Payment
            </Link>
          </>
        }
      />

      {/* Global Search Results Banner */}
      {searchResults && sp.q ? (
        <Card className="border-[#176B52]/30">
          <CardHeader>
            <CardTitle>Search results for &ldquo;{sp.q}&rdquo;</CardTitle>
            <Link
              href="/dashboard"
              className="text-xs font-medium text-[#737373] hover:underline"
            >
              Clear search
            </Link>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
            <div>
              <p className="font-semibold text-[#171717]">
                Properties ({searchResults.properties.length})
              </p>
              <ul className="mt-1 space-y-1">
                {searchResults.properties.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/properties/${p.id}`}
                      className="text-[#176B52] hover:underline"
                    >
                      {p.name} ({p.city})
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-semibold text-[#171717]">
                Units ({searchResults.units.length})
              </p>
              <ul className="mt-1 space-y-1">
                {searchResults.units.map((u) => (
                  <li key={u.id}>
                    <Link
                      href={`/properties/${u.property.id}/units`}
                      className="text-[#176B52] hover:underline"
                    >
                      {u.property.name} · Unit {u.unitNumber}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-semibold text-[#171717]">
                Tenants ({searchResults.tenants.length})
              </p>
              <ul className="mt-1 space-y-1">
                {searchResults.tenants.map((t) => (
                  <li key={t.id}>
                    <Link
                      href={`/tenants/${t.id}`}
                      className="text-[#176B52] hover:underline"
                    >
                      {t.fullName} ({t.mobileNumber})
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-semibold text-[#171717]">
                Payments & Docs ({searchResults.payments.length + searchResults.documents.length})
              </p>
              <ul className="mt-1 space-y-1">
                {searchResults.payments.map((pay) => (
                  <li key={pay.id}>
                    <Link
                      href={`/payments/${pay.id}`}
                      className="text-[#176B52] hover:underline"
                    >
                      {pay.receiptNumber} · {pay.tenant.fullName}
                    </Link>
                  </li>
                ))}
                {searchResults.documents.map((doc) => (
                  <li key={doc.id}>
                    <Link
                      href="/documents"
                      className="text-[#4778A8] hover:underline"
                    >
                      {doc.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Dashboard Filters */}
      <form
        method="GET"
        className="flex flex-wrap items-center gap-3 rounded-lg border border-[#EAEAEA] bg-white p-4"
      >
        <select
          name="range"
          defaultValue={range}
          className="h-9 rounded-md border border-[#EAEAEA] bg-white px-3 text-sm"
        >
          <option value="current_month">Current Month</option>
          <option value="previous_month">Previous Month</option>
          <option value="last_3_months">Last 3 Months</option>
          <option value="last_6_months">Last 6 Months</option>
          <option value="last_12_months">Last 12 Months</option>
        </select>

        <select
          name="propertyId"
          defaultValue={sp.propertyId ?? "ALL"}
          className="h-9 rounded-md border border-[#EAEAEA] bg-white px-3 text-sm"
        >
          <option value="ALL">All Properties</option>
          {propertiesList.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <button
          type="submit"
          className="h-9 rounded-md border border-[#EAEAEA] bg-[#F7F8F7] px-4 text-sm font-medium text-[#171717] hover:bg-[#EAEAEA]/60"
        >
          Apply Filters
        </button>
      </form>

      {/* Primary KPI Grid (12 KPIs across clean rows) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#737373]">
              Expected Rent ({rangeLabel})
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[#171717]">
              {formatINR(kpis.monthlyExpectedRent)}
            </p>
            <p className="mt-1 text-xs text-[#737373]">
              Collection Rate: {kpis.collectionRate}%
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#737373]">Rent Collected</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[#176B52]">
              {formatINR(kpis.rentCollected)}
            </p>
            <p className="mt-1 text-xs text-[#737373]">
              Completed ledger payments
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#737373]">Pending Rent</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[#9C6514]">
              {formatINR(kpis.pendingRent)}
            </p>
            <p className="mt-1 text-xs text-[#737373]">
              Total open invoice balances
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#737373]">Overdue Rent</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[#B83A3A]">
              {formatINR(kpis.overdueRent)}
            </p>
            <p className="mt-1 text-xs text-[#737373]">Past due date</p>
          </CardContent>
        </Card>
      </div>

      {/* Portfolio & Tenant KPIs */}
      <div className="grid gap-4 grid-cols-2 sm:grid-cols-4 lg:grid-cols-8">
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] text-[#737373]">Properties</p>
            <p className="mt-1 text-lg font-semibold tabular-nums">
              {kpis.totalProperties}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] text-[#737373]">Total Units</p>
            <p className="mt-1 text-lg font-semibold tabular-nums">
              {kpis.totalUnits}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] text-[#737373]">Occupied</p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-[#176B52]">
              {kpis.occupiedUnits}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] text-[#737373]">Vacant</p>
            <p className="mt-1 text-lg font-semibold tabular-nums">
              {kpis.vacantUnits}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] text-[#737373]">Occupancy</p>
            <p className="mt-1 text-lg font-semibold tabular-nums">
              {kpis.occupancyRate}%
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] text-[#737373]">Active Tenants</p>
            <p className="mt-1 text-lg font-semibold tabular-nums">
              {kpis.activeTenants}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] text-[#737373]">Upcoming</p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-[#4778A8]">
              {kpis.upcomingTenants}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3.5">
            <p className="text-[11px] text-[#737373]">Leaving</p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-[#9C6514]">
              {kpis.tenantsLeaving}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <DashboardCharts
        monthlySeries={charts.monthlySeries}
        propertyIncome={charts.propertyIncome}
      />

      {/* Actionable Operational Sections */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Overdue Tenants & Due Today */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-[#B83A3A]" />
              Overdue & Due Today
            </CardTitle>
            <Link
              href="/rent?status=OVERDUE"
              className="text-xs font-medium text-[#176B52] hover:underline"
            >
              View all
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {sections.overdueInvoices.length === 0 &&
            sections.dueTodayInvoices.length === 0 ? (
              <p className="text-sm text-[#737373]">
                All due invoices are settled. No overdue balances.
              </p>
            ) : (
              <>
                {sections.overdueInvoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between border-b border-[#EAEAEA] pb-2.5 last:border-b-0 text-xs"
                  >
                    <div>
                      <Link
                        href={`/rent/invoices/${inv.id}`}
                        className="font-semibold text-[#171717] hover:text-[#176B52]"
                      >
                        {inv.tenant.fullName}
                      </Link>
                      <p className="text-[#737373]">
                        {inv.property.name} · Unit {inv.unit.unitNumber} · Due{" "}
                        {formatDateIN(inv.dueDate)}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="font-semibold tabular-nums text-[#B83A3A]">
                        {formatINR(inv.outstandingAmount)}
                      </span>
                      <div className="mt-0.5">
                        <Badge tone="danger">OVERDUE</Badge>
                      </div>
                    </div>
                  </div>
                ))}
                {sections.dueTodayInvoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between border-b border-[#EAEAEA] pb-2.5 last:border-b-0 text-xs"
                  >
                    <div>
                      <Link
                        href={`/rent/invoices/${inv.id}`}
                        className="font-semibold text-[#171717]"
                      >
                        {inv.tenant.fullName}
                      </Link>
                      <p className="text-[#737373]">
                        {inv.property.name} · Unit {inv.unit.unitNumber} · Due
                        Today
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums text-[#9C6514]">
                      {formatINR(inv.outstandingAmount)}
                    </span>
                  </div>
                ))}
              </>
            )}
          </CardContent>
        </Card>

        {/* Recent Payments */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Payments</CardTitle>
            <Link
              href="/payments"
              className="text-xs font-medium text-[#176B52] hover:underline"
            >
              View ledger
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {sections.recentPayments.length === 0 ? (
              <p className="text-sm text-[#737373]">No payments recorded yet.</p>
            ) : (
              sections.recentPayments.map((pay) => (
                <div
                  key={pay.id}
                  className="flex items-center justify-between border-b border-[#EAEAEA] pb-2.5 last:border-b-0 text-xs"
                >
                  <div>
                    <Link
                      href={`/payments/${pay.id}`}
                      className="font-semibold text-[#176B52] hover:underline"
                    >
                      {pay.tenant.fullName}
                    </Link>
                    <p className="text-[#737373]">
                      {pay.property.name} · Unit {pay.unit.unitNumber} ·{" "}
                      {formatDateIN(pay.paymentDate)} ({pay.paymentMethod})
                    </p>
                  </div>
                  <span className="font-semibold tabular-nums text-[#176B52]">
                    {formatINR(pay.amountReceived)}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Move-ins, Move-outs & Expiring Agreements */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-[#4778A8]" />
              Move-Ins, Move-Outs & Agreements
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div>
              <p className="font-semibold text-[#171717]">
                Upcoming Move-Ins ({sections.upcomingMoveIns.length})
              </p>
              {sections.upcomingMoveIns.length === 0 ? (
                <p className="mt-1 text-[#737373]">None scheduled.</p>
              ) : (
                <ul className="mt-1.5 space-y-1">
                  {sections.upcomingMoveIns.map((t) => (
                    <li key={t.id} className="flex justify-between">
                      <Link
                        href={`/tenancies/${t.id}`}
                        className="text-[#176B52] hover:underline"
                      >
                        {t.tenant.fullName} ({t.property.name} · {t.unit.unitNumber})
                      </Link>
                      <span className="text-[#737373]">
                        {formatDateIN(t.moveInDate)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <p className="font-semibold text-[#171717]">
                Upcoming Move-Outs ({sections.upcomingMoveOuts.length})
              </p>
              {sections.upcomingMoveOuts.length === 0 ? (
                <p className="mt-1 text-[#737373]">None in notice period.</p>
              ) : (
                <ul className="mt-1.5 space-y-1">
                  {sections.upcomingMoveOuts.map((t) => (
                    <li key={t.id} className="flex justify-between">
                      <Link
                        href={`/tenancies/${t.id}`}
                        className="text-[#9C6514] hover:underline"
                      >
                        {t.tenant.fullName} ({t.property.name} · {t.unit.unitNumber})
                      </Link>
                      <span className="text-[#737373]">
                        {formatDateIN(t.expectedMoveOutDate)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <p className="font-semibold text-[#171717]">
                Agreements Expiring (60d) ({sections.expiringAgreements.length})
              </p>
              {sections.expiringAgreements.length === 0 ? (
                <p className="mt-1 text-[#737373]">
                  No agreements expiring within 60 days.
                </p>
              ) : (
                <ul className="mt-1.5 space-y-1">
                  {sections.expiringAgreements.map((a) => (
                    <li key={a.id} className="flex justify-between">
                      <span>
                        {a.tenant.fullName} · {a.property.name} {a.unit.unitNumber}
                      </span>
                      <Badge tone={getStatusTone(a.status)}>
                        {formatDateIN(a.endDate)}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Vacant Units & Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle>Vacant Units & Recent Activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div>
              <p className="font-semibold text-[#171717]">
                Vacant Units ({sections.vacantUnitsList.length})
              </p>
              {sections.vacantUnitsList.length === 0 ? (
                <p className="mt-1 text-[#737373]">100% occupied.</p>
              ) : (
                <ul className="mt-1.5 space-y-1">
                  {sections.vacantUnitsList.map((u) => (
                    <li key={u.id} className="flex justify-between">
                      <Link
                        href={`/properties/${u.property.id}/units`}
                        className="text-[#176B52] hover:underline inline-flex items-center gap-1"
                      >
                        {u.property.name} · Unit {u.unitNumber}
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                      <span className="tabular-nums text-[#737373]">
                        {formatINR(u.defaultRent)}/mo
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="border-t border-[#EAEAEA] pt-3">
              <p className="font-semibold text-[#171717]">Recent Activity</p>
              {sections.recentActivity.length === 0 ? (
                <p className="mt-1 text-[#737373]">No workspace activity yet.</p>
              ) : (
                <ul className="mt-1.5 space-y-1.5">
                  {sections.recentActivity.map((log) => (
                    <li
                      key={log.id}
                      className="flex items-start justify-between gap-2"
                    >
                      <span className="text-[#171717]">{log.summary}</span>
                      <span className="shrink-0 text-[#737373]">
                        {formatDateTimeIN(log.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
