import React from "react";
import Link from "next/link";
import { Plus, Wallet, Download } from "lucide-react";
import { requirePageAuth } from "@/lib/auth";
import { listPayments } from "@/services/payment.service";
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

export default async function PaymentsPage() {
  const ctx = await requirePageAuth();
  const payments = await listPayments(ctx.organization.id);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payments"
        description="Immutable payment ledger, invoice allocations, and downloadable PDF receipts."
        actions={
          <Link
            href="/payments/new"
            className="inline-flex items-center gap-1.5 rounded-md bg-[#176B52] px-4 py-2 text-sm font-medium text-white hover:bg-[#125742]"
          >
            <Plus className="h-4 w-4" />
            Record Payment
          </Link>
        }
      />

      {payments.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="No payments recorded yet"
          description="Record cash, UPI, NEFT, IMPS, or cheque rent payments and download PDF receipts."
          action={
            <Link
              href="/payments/new"
              className="inline-flex items-center gap-1.5 rounded-md bg-[#176B52] px-4 py-2 text-sm font-medium text-white"
            >
              <Plus className="h-4 w-4" />
              Record Payment
            </Link>
          }
        />
      ) : (
        <TableWrapper>
          <Table>
            <TableHead>
              <TableRow>
                <TableTh>Receipt #</TableTh>
                <TableTh>Date</TableTh>
                <TableTh>Tenant</TableTh>
                <TableTh>Property · Unit</TableTh>
                <TableTh>Method</TableTh>
                <TableTh>Status</TableTh>
                <TableTh className="text-right">Amount</TableTh>
                <TableTh className="text-right">Receipt</TableTh>
              </TableRow>
            </TableHead>
            <tbody>
              {payments.map((p) => (
                <TableRow key={p.id}>
                  <TableTd>
                    <Link
                      href={`/payments/${p.id}`}
                      className="font-medium text-[#176B52] hover:underline"
                    >
                      {p.receiptNumber}
                    </Link>
                  </TableTd>
                  <TableTd className="text-[#737373]">
                    {formatDateIN(p.paymentDate)}
                  </TableTd>
                  <TableTd>
                    <Link
                      href={`/tenants/${p.tenant.id}`}
                      className="hover:underline"
                    >
                      {p.tenant.fullName}
                    </Link>
                  </TableTd>
                  <TableTd className="text-[#737373]">
                    {p.property.name} · {p.unit.unitNumber}
                  </TableTd>
                  <TableTd>{p.paymentMethod.replaceAll("_", " ")}</TableTd>
                  <TableTd>
                    <Badge tone={getStatusTone(p.status)}>{p.status}</Badge>
                  </TableTd>
                  <TableTd className="text-right font-semibold tabular-nums">
                    {formatINR(p.amountReceived)}
                  </TableTd>
                  <TableTd className="text-right">
                    <a
                      href={`/api/payments/${p.id}/receipt`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#4778A8] hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" />
                      PDF
                    </a>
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
