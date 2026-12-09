import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Plus, Building2 } from "lucide-react";
import { requirePageAuth } from "@/lib/auth";
import { getPropertyDashboard } from "@/services/property.service";
import { formatINR } from "@/lib/utils/money";
import { formatDateIN } from "@/lib/utils/date";
import { PageHeader, EmptyState } from "@/components/ui/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, getStatusTone } from "@/components/ui/badge";
import {
  Table,
  TableHead,
  TableRow,
  TableTd,
  TableTh,
  TableWrapper,
} from "@/components/ui/table";

export default async function PropertyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requirePageAuth();
  const { id } = await params;

  let data;
  try {
    data = await getPropertyDashboard(ctx.organization.id, id);
  } catch {
    notFound();
  }

  const { property, metrics, currentTenants } = data;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs text-[#737373]">
        <Link
          href="/properties"
          className="inline-flex items-center gap-1 hover:text-[#171717]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Properties
        </Link>
      </div>

      <PageHeader
        title={property.name}
        description={`${property.addressLine1}, ${property.city}, ${property.state} — ${property.pinCode}`}
        actions={
          <>
            <Link
              href={`/properties/${property.id}/units`}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#EAEAEA] bg-white px-3.5 py-2 text-sm font-medium text-[#171717] hover:bg-[#F7F8F7]"
            >
              Manage Units
            </Link>
            <Link
              href={`/tenants/new?propertyId=${property.id}`}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#176B52] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#125742]"
            >
              <Plus className="h-4 w-4" />
              Assign Tenant
            </Link>
          </>
        }
      />

      {/* Property KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#737373]">Occupancy</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[#171717]">
              {metrics.occupancyRate}%
            </p>
            <p className="mt-1 text-xs text-[#737373]">
              {metrics.occupiedUnits} occupied · {metrics.vacantUnits} vacant ·{" "}
              {metrics.maintenanceUnits} maint.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#737373]">
              Expected Monthly Rent
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[#171717]">
              {formatINR(metrics.expectedMonthlyRent)}
            </p>
            <p className="mt-1 text-xs text-[#737373]">
              Across {currentTenants.length} active tenancies
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#737373]">
              Collected Rental Income
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[#176B52]">
              {formatINR(metrics.collectedRentalIncome)}
            </p>
            <p className="mt-1 text-xs text-[#737373]">
              Outstanding: {formatINR(metrics.outstandingRent)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-[#737373]">
              Property Expenses
            </p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[#171717]">
              {formatINR(metrics.totalExpenses)}
            </p>
            <p className="mt-1 text-xs text-[#737373]">
              {property.expenses.length} recent expense entries
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Units Overview Table */}
      <Card>
        <CardHeader>
          <CardTitle>Rental Units ({property.units.length})</CardTitle>
          <Link
            href={`/properties/${property.id}/units`}
            className="text-xs font-medium text-[#176B52] hover:underline"
          >
            Add / Edit Units
          </Link>
        </CardHeader>
        <CardContent className="p-0">
          {property.units.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Building2}
                title="No rental units configured"
                description="Add individual flats, rooms, or shops under this property."
                action={
                  <Link
                    href={`/properties/${property.id}/units`}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#176B52] px-4 py-2 text-sm font-medium text-white"
                  >
                    Add Units
                  </Link>
                }
              />
            </div>
          ) : (
            <TableWrapper className="border-0 rounded-none">
              <Table>
                <TableHead>
                  <TableRow>
                    <TableTh>Unit</TableTh>
                    <TableTh>Floor</TableTh>
                    <TableTh>Type</TableTh>
                    <TableTh>Status</TableTh>
                    <TableTh>Current Tenant</TableTh>
                    <TableTh className="text-right">Default Rent</TableTh>
                  </TableRow>
                </TableHead>
                <tbody>
                  {property.units.map((unit) => {
                    const activeTenancy = unit.tenancies[0];
                    return (
                      <TableRow key={unit.id}>
                        <TableTd className="font-medium">
                          {unit.unitNumber}
                        </TableTd>
                        <TableTd className="text-[#737373]">{unit.floor}</TableTd>
                        <TableTd className="text-[#737373]">
                          {unit.unitType}
                        </TableTd>
                        <TableTd>
                          <Badge tone={getStatusTone(unit.status)}>
                            {unit.status}
                          </Badge>
                        </TableTd>
                        <TableTd>
                          {activeTenancy ? (
                            <Link
                              href={`/tenants/${activeTenancy.tenant.id}`}
                              className="text-sm font-medium text-[#176B52] hover:underline"
                            >
                              {activeTenancy.tenant.fullName}
                            </Link>
                          ) : (
                            <span className="text-xs text-[#737373]">—</span>
                          )}
                        </TableTd>
                        <TableTd className="text-right font-medium tabular-nums">
                          {formatINR(unit.defaultRent)}
                        </TableTd>
                      </TableRow>
                    );
                  })}
                </tbody>
              </Table>
            </TableWrapper>
          )}
        </CardContent>
      </Card>

      {/* Current Tenants List */}
      <Card>
        <CardHeader>
          <CardTitle>Current Tenants ({currentTenants.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {currentTenants.length === 0 ? (
            <p className="p-5 text-sm text-[#737373]">
              No active tenants assigned to this property yet.
            </p>
          ) : (
            <TableWrapper className="border-0 rounded-none">
              <Table>
                <TableHead>
                  <TableRow>
                    <TableTh>Tenant</TableTh>
                    <TableTh>Unit</TableTh>
                    <TableTh>Move-in Date</TableTh>
                    <TableTh>Status</TableTh>
                    <TableTh className="text-right">Monthly Rent</TableTh>
                  </TableRow>
                </TableHead>
                <tbody>
                  {currentTenants.map((t) => (
                    <TableRow key={t.id}>
                      <TableTd>
                        <Link
                          href={`/tenants/${t.tenant.id}`}
                          className="font-medium text-[#176B52] hover:underline"
                        >
                          {t.tenant.fullName}
                        </Link>
                      </TableTd>
                      <TableTd>{t.unit.unitNumber}</TableTd>
                      <TableTd className="text-[#737373]">
                        {formatDateIN(t.moveInDate)}
                      </TableTd>
                      <TableTd>
                        <Badge tone={getStatusTone(t.status)}>{t.status}</Badge>
                      </TableTd>
                      <TableTd className="text-right font-medium tabular-nums">
                        {formatINR(t.monthlyRent)}
                      </TableTd>
                    </TableRow>
                  ))}
                </tbody>
              </Table>
            </TableWrapper>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
