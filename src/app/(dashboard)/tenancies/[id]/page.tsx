import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requirePageAuth } from "@/lib/auth";
import { getTenancyDetail } from "@/services/tenant.service";
import { decimalToNumber, formatINR } from "@/lib/utils/money";
import { formatDateIN } from "@/lib/utils/date";
import { PageHeader } from "@/components/ui/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, getStatusTone } from "@/components/ui/badge";
import { TenancyLifecycleActions } from "@/components/tenants/tenancy-lifecycle-actions";

export default async function TenancyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requirePageAuth();
  const { id } = await params;

  let tenancy;
  try {
    tenancy = await getTenancyDetail(ctx.organization.id, id);
  } catch {
    notFound();
  }

  const heldDeposit = decimalToNumber(
    tenancy.securityDeposit?.heldAmount ?? tenancy.securityDepositAmount
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs text-[#737373]">
        <Link
          href="/tenancies"
          className="inline-flex items-center gap-1 hover:text-[#171717]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Tenancies
        </Link>
      </div>

      <PageHeader
        title={`${tenancy.tenant.fullName} — ${tenancy.property.name} Unit ${tenancy.unit.unitNumber}`}
        description={`Move-in ${formatDateIN(tenancy.moveInDate)} · Due on ${tenancy.rentDueDay}th (${tenancy.billingFrequency})`}
        actions={
          <Badge tone={getStatusTone(tenancy.status)}>
            {tenancy.status.replaceAll("_", " ")}
          </Badge>
        }
      />

      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[#737373]">Monthly Rent</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {formatINR(tenancy.monthlyRent)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[#737373]">Additional Charges</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {formatINR(tenancy.additionalCharges)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[#737373]">Security Deposit Held</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {formatINR(heldDeposit)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[#737373]">Deposit Status</p>
            <p className="mt-1 text-sm font-semibold">
              {tenancy.securityDeposit?.status ?? "N/A"}
            </p>
            {tenancy.securityDeposit?.settledDate ? (
              <p className="mt-1 text-xs text-[#737373]">
                Refunded: {formatINR(tenancy.securityDeposit.refundedAmount)} ·
                Deducted: {formatINR(tenancy.securityDeposit.deductedAmount)}
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <TenancyLifecycleActions
        tenancyId={tenancy.id}
        status={tenancy.status}
        heldDeposit={heldDeposit}
      />

      <Card>
        <CardHeader>
          <CardTitle>Related Links</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3 text-sm">
          <Link
            href={`/tenants/${tenancy.tenant.id}`}
            className="rounded-md border border-[#EAEAEA] px-3 py-1.5 font-medium text-[#176B52] hover:bg-[#F7F8F7]"
          >
            View Tenant Profile
          </Link>
          <Link
            href={`/properties/${tenancy.property.id}`}
            className="rounded-md border border-[#EAEAEA] px-3 py-1.5 font-medium text-[#176B52] hover:bg-[#F7F8F7]"
          >
            View Property Dashboard
          </Link>
          <Link
            href={`/rent-revisions?tenancyId=${tenancy.id}`}
            className="rounded-md border border-[#EAEAEA] px-3 py-1.5 font-medium text-[#4778A8] hover:bg-[#F7F8F7]"
          >
            Schedule Rent Revision
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
