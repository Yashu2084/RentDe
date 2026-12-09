import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Plus } from "lucide-react";
import { requirePageAuth } from "@/lib/auth";
import { getInvoiceDetail } from "@/services/rent.service";
import { decimalToNumber, formatINR } from "@/lib/utils/money";
import { formatDateIN } from "@/lib/utils/date";
import { PageHeader } from "@/components/ui/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, getStatusTone } from "@/components/ui/badge";
import { InvoiceActions } from "@/components/payments/invoice-actions";

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requirePageAuth();
  const { id } = await params;

  let invoice;
  try {
    invoice = await getInvoiceDetail(ctx.organization.id, id);
  } catch {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs text-[#737373]">
        <Link
          href="/rent"
          className="inline-flex items-center gap-1 hover:text-[#171717]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Rent & Invoices
        </Link>
      </div>

      <PageHeader
        title={`Invoice ${invoice.invoiceNumber}`}
        description={`${invoice.tenant.fullName} · ${invoice.property.name} Unit ${invoice.unit.unitNumber} · Period ${invoice.billingPeriodKey}`}
        actions={
          decimalToNumber(invoice.outstandingAmount) > 0 ? (
            <Link
              href={`/payments/new?tenancyId=${invoice.tenancyId}`}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#176B52] px-4 py-2 text-sm font-medium text-white hover:bg-[#125742]"
            >
              <Plus className="h-4 w-4" />
              Record Payment
            </Link>
          ) : null
        }
      />

      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[#737373]">Status</p>
            <div className="mt-2">
              <Badge tone={getStatusTone(invoice.status)}>
                {invoice.status.replaceAll("_", " ")}
              </Badge>
            </div>
            <p className="mt-2 text-xs text-[#737373]">
              Due: {formatDateIN(invoice.dueDate)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[#737373]">Total Invoice</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {formatINR(invoice.totalAmount)}
            </p>
            <p className="mt-1 text-xs text-[#737373]">
              Base {formatINR(invoice.baseRent)} + Charges{" "}
              {formatINR(invoice.additionalCharges)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[#737373]">Amount Paid</p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-[#1F7A4D]">
              {formatINR(invoice.paidAmount)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[#737373]">Outstanding Balance</p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-[#B83A3A]">
              {formatINR(invoice.outstandingAmount)}
            </p>
          </CardContent>
        </Card>
      </div>

      {invoice.prorationNote ? (
        <div className="rounded-md border border-[#D0DFEE] bg-[#EEF3F8] px-4 py-3 text-xs text-[#4778A8]">
          {invoice.prorationNote}
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Payment Allocations</CardTitle>
        </CardHeader>
        <CardContent>
          {invoice.allocations.length === 0 ? (
            <p className="text-sm text-[#737373]">
              No payment allocations applied to this invoice yet.
            </p>
          ) : (
            <div className="space-y-2 text-sm">
              {invoice.allocations.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between border-b border-[#EAEAEA] pb-2 last:border-b-0"
                >
                  <div>
                    <Link
                      href={`/payments/${a.payment.id}`}
                      className="font-medium text-[#176B52] hover:underline"
                    >
                      {a.payment.receiptNumber}
                    </Link>
                    <span className="ml-2 text-xs text-[#737373]">
                      {formatDateIN(a.payment.paymentDate)} ·{" "}
                      {a.payment.paymentMethod}
                      {a.isReversed ? " (REVERSED)" : ""}
                    </span>
                  </div>
                  <span className="font-medium tabular-nums">
                    {formatINR(a.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <InvoiceActions
        invoiceId={invoice.id}
        status={invoice.status}
        paidAmount={decimalToNumber(invoice.paidAmount)}
      />
    </div>
  );
}
