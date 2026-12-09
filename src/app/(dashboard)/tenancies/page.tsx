import React from "react";
import Link from "next/link";
import { FileCheck2, Plus } from "lucide-react";
import { requirePageAuth } from "@/lib/auth";
import { listTenancies } from "@/services/tenant.service";
import { formatINR } from "@/lib/utils/money";
import { formatDateIN } from "@/lib/utils/date";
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

export default async function TenanciesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const ctx = await requirePageAuth();
  const sp = await searchParams;
  const tenancies = await listTenancies(ctx.organization.id, {
    status: sp.status,
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tenancies"
        description="Track move-ins, notice periods, move-outs, and deposit settlements."
        actions={
          <Link
            href="/tenants/new"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#176B52] px-4 py-2 text-sm font-medium text-white hover:bg-[#125742]"
          >
            <Plus className="h-4 w-4" />
            New Tenancy
          </Link>
        }
      />

      <form
        method="GET"
        className="flex flex-wrap items-center gap-3 rounded-lg border border-[#EAEAEA] bg-white p-4"
      >
        <select
          name="status"
          defaultValue={sp.status ?? "ALL"}
          className="h-9 rounded-md border border-[#EAEAEA] bg-white px-3 text-sm"
        >
          <option value="ALL">All Stages</option>
          <option value="UPCOMING">Upcoming</option>
          <option value="ACTIVE">Active</option>
          <option value="NOTICE_GIVEN">Notice Given</option>
          <option value="VACATING">Vacating</option>
          <option value="ENDED">Ended</option>
        </select>
        <button
          type="submit"
          className="h-9 rounded-md border border-[#EAEAEA] bg-[#F7F8F7] px-4 text-sm font-medium"
        >
          Filter
        </button>
      </form>

      {tenancies.length === 0 ? (
        <EmptyState
          icon={FileCheck2}
          title="No tenancies yet"
          description="Assign a tenant to a vacant unit to start tracking rent and tenancy milestones."
        />
      ) : (
        <TableWrapper>
          <Table>
            <TableHead>
              <TableRow>
                <TableTh>Tenant</TableTh>
                <TableTh>Property · Unit</TableTh>
                <TableTh>Move-in</TableTh>
                <TableTh>Stage</TableTh>
                <TableTh className="text-right">Monthly Rent</TableTh>
                <TableTh className="text-right">Deposit</TableTh>
              </TableRow>
            </TableHead>
            <tbody>
              {tenancies.map((t) => (
                <TableRow key={t.id}>
                  <TableTd>
                    <Link
                      href={`/tenancies/${t.id}`}
                      className="font-medium text-[#176B52] hover:underline"
                    >
                      {t.tenant.fullName}
                    </Link>
                  </TableTd>
                  <TableTd>
                    {t.property.name} · Unit {t.unit.unitNumber}
                  </TableTd>
                  <TableTd className="text-[#737373]">
                    {formatDateIN(t.moveInDate)}
                  </TableTd>
                  <TableTd>
                    <Badge tone={getStatusTone(t.status)}>
                      {t.status.replaceAll("_", " ")}
                    </Badge>
                  </TableTd>
                  <TableTd className="text-right font-medium tabular-nums">
                    {formatINR(t.monthlyRent)}
                  </TableTd>
                  <TableTd className="text-right tabular-nums text-[#737373]">
                    {formatINR(t.securityDeposit?.heldAmount ?? t.securityDepositAmount)}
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
