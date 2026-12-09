import React from "react";
import Link from "next/link";
import { Plus, Users } from "lucide-react";
import { requirePageAuth } from "@/lib/auth";
import { listTenants } from "@/services/tenant.service";
import { formatINR } from "@/lib/utils/money";
import { PageHeader, EmptyState } from "@/components/ui/empty-state";
import { Badge, getStatusTone } from "@/components/ui/badge";
import {
  Table,
  TableHead,
  TableRow,
  TableTd,
  TableTh,
  TableWrapper,
} from "@/components/ui/table";

export default async function TenantsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string }>;
}) {
  const ctx = await requirePageAuth();
  const sp = await searchParams;
  const tenants = await listTenants(ctx.organization.id, {
    search: sp.search,
    status: sp.status,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tenants"
        description="Manage tenant profiles, active units, balances, and rental history."
        actions={
          <Link
            href="/tenants/new"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#176B52] px-4 py-2 text-sm font-medium text-white hover:bg-[#125742]"
          >
            <Plus className="h-4 w-4" />
            Register Tenant
          </Link>
        }
      />

      <form
        method="GET"
        className="flex flex-col gap-3 rounded-lg border border-[#EAEAEA] bg-white p-4 sm:flex-row sm:items-center"
      >
        <input
          type="search"
          name="search"
          defaultValue={sp.search ?? ""}
          placeholder="Search tenant name, mobile, or email..."
          className="h-9 flex-1 rounded-md border border-[#EAEAEA] bg-white px-3 text-sm focus:border-[#176B52] focus:outline-none"
        />
        <select
          name="status"
          defaultValue={sp.status ?? "ALL"}
          className="h-9 rounded-md border border-[#EAEAEA] bg-white px-3 text-sm focus:border-[#176B52] focus:outline-none"
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="UPCOMING">Upcoming</option>
          <option value="NOTICE_GIVEN">Notice Given</option>
          <option value="VACATING">Vacating</option>
          <option value="VACATED">Vacated</option>
        </select>
        <button
          type="submit"
          className="h-9 rounded-md border border-[#EAEAEA] bg-[#F7F8F7] px-4 text-sm font-medium text-[#171717]"
        >
          Filter
        </button>
      </form>

      {tenants.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No tenants found"
          description="Register your first tenant and assign them to a rental unit."
          action={
            <Link
              href="/tenants/new"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#176B52] px-4 py-2 text-sm font-medium text-white"
            >
              <Plus className="h-4 w-4" />
              Register Tenant
            </Link>
          }
        />
      ) : (
        <TableWrapper>
          <Table>
            <TableHead>
              <TableRow>
                <TableTh>Tenant</TableTh>
                <TableTh>Mobile</TableTh>
                <TableTh>Property & Unit</TableTh>
                <TableTh>Status</TableTh>
                <TableTh className="text-right">Monthly Rent</TableTh>
                <TableTh className="text-right">Outstanding</TableTh>
              </TableRow>
            </TableHead>
            <tbody>
              {tenants.map((tenant) => (
                <TableRow key={tenant.id}>
                  <TableTd>
                    <Link
                      href={`/tenants/${tenant.id}`}
                      className="font-medium text-[#176B52] hover:underline"
                    >
                      {tenant.fullName}
                    </Link>
                    {tenant.email ? (
                      <p className="text-xs text-[#737373]">{tenant.email}</p>
                    ) : null}
                  </TableTd>
                  <TableTd className="text-[#737373]">
                    {tenant.mobileNumber}
                  </TableTd>
                  <TableTd>
                    {tenant.activeTenancy ? (
                      <Link
                        href={`/tenancies/${tenant.activeTenancy.id}`}
                        className="text-sm text-[#171717] hover:text-[#176B52]"
                      >
                        {tenant.activeTenancy.property.name} · Unit{" "}
                        {tenant.activeTenancy.unit.unitNumber}
                      </Link>
                    ) : (
                      <span className="text-xs text-[#737373]">Unassigned</span>
                    )}
                  </TableTd>
                  <TableTd>
                    <Badge tone={getStatusTone(tenant.status)}>
                      {tenant.status.replaceAll("_", " ")}
                    </Badge>
                  </TableTd>
                  <TableTd className="text-right font-medium tabular-nums">
                    {tenant.activeTenancy
                      ? formatINR(tenant.activeTenancy.monthlyRent)
                      : "—"}
                  </TableTd>
                  <TableTd
                    className={`text-right font-medium tabular-nums ${
                      tenant.outstandingBalance > 0
                        ? "text-[#B83A3A]"
                        : "text-[#171717]"
                    }`}
                  >
                    {formatINR(tenant.outstandingBalance)}
                  </TableTd>
                </TableRow>
              ))}
            </tbody>
          </Table>
        </TableWrapper>
      )}
    </div>
  );
}
