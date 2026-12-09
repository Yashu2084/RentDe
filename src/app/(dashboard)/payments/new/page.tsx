import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requirePageAuth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { decimalToNumber } from "@/lib/utils/money";
import { PageHeader } from "@/components/ui/empty-state";
import { RecordPaymentForm } from "@/components/payments/record-payment-form";

export default async function NewPaymentPage({
  searchParams,
}: {
  searchParams: Promise<{ tenancyId?: string; tenantId?: string }>;
}) {
  const ctx = await requirePageAuth();
  const sp = await searchParams;

  const tenancies = await prisma.tenancy.findMany({
    where: {
      organizationId: ctx.organization.id,
      status: { in: ["ACTIVE", "NOTICE_GIVEN", "VACATING", "UPCOMING"] },
    },
    include: {
      tenant: { select: { id: true, fullName: true } },
      property: { select: { name: true } },
      unit: { select: { unitNumber: true } },
      rentInvoices: {
        where: {
          status: { in: ["UNPAID", "PARTIALLY_PAID", "OVERDUE"] },
          outstandingAmount: { gt: 0 },
        },
        orderBy: [{ periodStart: "asc" }, { dueDate: "asc" }],
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const serialized = tenancies.map((t) => ({
    id: t.id,
    tenantId: t.tenantId,
    tenantName: t.tenant.fullName,
    propertyName: t.property.name,
    unitNumber: t.unit.unitNumber,
    monthlyRent: decimalToNumber(t.monthlyRent),
    openInvoices: t.rentInvoices.map((inv) => ({
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      billingPeriodKey: inv.billingPeriodKey,
      outstandingAmount: decimalToNumber(inv.outstandingAmount),
    })),
  }));

  const defaultTenancyId =
    sp.tenancyId ??
    (sp.tenantId
      ? serialized.find((t) => t.tenantId === sp.tenantId)?.id
      : undefined);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs text-[#737373]">
        <Link
          href="/payments"
          className="inline-flex items-center gap-1 hover:text-[#171717]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Payments
        </Link>
      </div>

      <PageHeader
        title="Record Rent Payment"
        description="Log full, partial, or advance rent payments with automatic invoice allocation."
      />

      <RecordPaymentForm
        tenancies={serialized}
        defaultTenancyId={defaultTenancyId}
      />
    </div>
  );
}
