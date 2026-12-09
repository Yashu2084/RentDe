import React from "react";
import { TrendingUp } from "lucide-react";
import { requirePageAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { listRentRevisions } from "@/services/rent-revision.service";
import { decimalToNumber, formatINR } from "@/lib/utils/money";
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
import { RentRevisionForm } from "@/components/payments/rent-revision-form";

export default async function RentRevisionsPage({
  searchParams,
}: {
  searchParams: Promise<{ tenancyId?: string }>;
}) {
  const ctx = await requirePageAuth();
  const sp = await searchParams;

  const [revisions, activeTenancies] = await Promise.all([
    listRentRevisions(ctx.organization.id, sp.tenancyId),
    prisma.tenancy.findMany({
      where: {
        organizationId: ctx.organization.id,
        status: { in: ["ACTIVE", "NOTICE_GIVEN", "UPCOMING"] },
      },
      include: {
        tenant: { select: { fullName: true } },
        property: { select: { name: true } },
        unit: { select: { unitNumber: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const tenancyChoices = activeTenancies.map((t) => ({
    id: t.id,
    tenantName: t.tenant.fullName,
    propertyName: t.property.name,
    unitNumber: t.unit.unitNumber,
    monthlyRent: decimalToNumber(t.monthlyRent),
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rent Revisions"
        description="Increase or decrease rent immediately or schedule future-dated revisions without altering historical invoices."
      />

      <RentRevisionForm
        tenancies={tenancyChoices}
        defaultTenancyId={sp.tenancyId}
      />

      {revisions.length === 0 ? (
        <EmptyState
          icon={TrendingUp}
          title="No rent revisions recorded"
          description="Schedule an annual escalation or rent adjustment above."
        />
      ) : (
        <TableWrapper>
          <Table>
            <TableHead>
              <TableRow>
                <TableTh>Tenant</TableTh>
                <TableTh>Property · Unit</TableTh>
                <TableTh>Type</TableTh>
                <TableTh>Effective Date</TableTh>
                <TableTh className="text-right">Previous</TableTh>
                <TableTh className="text-right">Revised</TableTh>
                <TableTh>Status</TableTh>
              </TableRow>
            </TableHead>
            <tbody>
              {revisions.map((r) => (
                <TableRow key={r.id}>
                  <TableTd className="font-medium">
                    {r.tenancy.tenant.fullName}
                  </TableTd>
                  <TableTd className="text-[#737373]">
                    {r.tenancy.property.name} · {r.tenancy.unit.unitNumber}
                  </TableTd>
                  <TableTd>
                    {r.revisionType} ({r.changeMode})
                  </TableTd>
                  <TableTd className="text-[#737373]">
                    {formatDateIN(r.effectiveDate)}
                  </TableTd>
                  <TableTd className="text-right tabular-nums">
                    {formatINR(r.previousRent)}
                  </TableTd>
                  <TableTd className="text-right font-semibold tabular-nums text-[#176B52]">
                    {formatINR(r.revisedRent)}
                  </TableTd>
                  <TableTd>
                    <Badge tone={getStatusTone(r.status)}>{r.status}</Badge>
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
