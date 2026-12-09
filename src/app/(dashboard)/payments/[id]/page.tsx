import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download } from "lucide-react";
import { requirePageAuth } from "@/lib/auth";
import { getPaymentDetail } from "@/services/payment.service";
import { formatINR } from "@/lib/utils/money";
import { formatDateIN } from "@/lib/utils/date";
import { PageHeader } from "@/components/ui/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, getStatusTone } from "@/components/ui/badge";
import { ReversePaymentButton } from "@/components/payments/reverse-payment-button";

export default async function PaymentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requirePageAuth();
  const { id } = await params;

  let detail;
  try {
    detail = await getPaymentDetail(ctx.organization.id, id);
  } catch {
    notFound();
  }

  const { payment, remainingOutstanding } = detail;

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
        title={`Receipt ${payment.receiptNumber}`}
        description={`${payment.tenant.fullName} · ${payment.property.name} Unit ${payment.unit.unitNumber}`}
        actions={
          <a
            href={`/api/payments/${payment.id}/receipt`}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#176B52] px-4 py-2 text-sm font-medium text-white hover:bg-[#125742]"
          >
            <Download className="h-4 w-4" />
            Download PDF Receipt
          </a>
        }
      />

      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[#737373]">Amount Received</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-[#176B52]">
              {formatINR(payment.amountReceived)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[#737373]">Payment Date & Method</p>
            <p className="mt-1 text-sm font-semibold">
              {formatDateIN(payment.paymentDate)}
            </p>
            <p className="mt-0.5 text-xs text-[#737373]">
              {payment.paymentMethod.replaceAll("_", " ")}
              {payment.transactionReference
                ? ` · ${payment.transactionReference}`
                : ""}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[#737373]">Status</p>
            <div className="mt-2">
              <Badge tone={getStatusTone(payment.status)}>
                {payment.status}
              </Badge>
            </div>
            {payment.reversalReason ? (
              <p className="mt-1 text-xs text-[#B83A3A]">
                {payment.reversalReason}
              </p>
            ) : null}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[#737373]">Remaining Outstanding</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {formatINR(remainingOutstanding)}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Invoice Allocations</CardTitle>
        </CardHeader>
        <CardContent>
          {payment.allocations.length === 0 ? (
            <p className="text-sm text-[#737373]">
              Stored as Advance Credit ({formatINR(payment.advanceAmount)}).
            </p>
          ) : (
            <div className="space-y-2 text-sm">
              {payment.allocations.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between border-b border-[#EAEAEA] pb-2 last:border-b-0"
                >
                  <div>
                    <Link
                      href={`/rent/invoices/${a.invoice.id}`}
                      className="font-medium text-[#176B52] hover:underline"
                    >
                      {a.invoice.invoiceNumber}
                    </Link>
                    <span className="ml-2 text-xs text-[#737373]">
                      Period {a.invoice.billingPeriodKey}
                      {a.isReversed ? " · REVERSED" : ""}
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

      {payment.status === "COMPLETED" ? (
        <ReversePaymentButton paymentId={payment.id} />
      ) : null}
    </div>
  );
}
