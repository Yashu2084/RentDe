import React from "react";
import Link from "next/link";
import { ReceiptIndianRupee, Plus } from "lucide-react";
import { requirePageAuth } from "@/lib/auth";
import { listInvoices } from "@/services/rent.service";
import { formatINR } from "@/lib/utils/money";
import { formatDateIN, nowIST } from "@/lib/utils/date";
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
import { GenerateInvoicesBar } from "@/components/payments/generate-invoices-bar";

export default async function RentPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const ctx = await requirePageAuth();
  const sp = await searchParams;
  const invoices = await listInvoices(ctx.organization.id, {
    status: sp.status,
  });
  const now = nowIST();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rent & Invoices"
        description="Generate monthly rent invoices and track paid, partial, and overdue balances."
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

      <GenerateInvoicesBar
        defaultYear={now.getFullYear()}
        defaultMonth={now.getMonth() + 1}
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
          <option value="ALL">All Statuses</option>
          <option value="UNPAID">Unpaid</option>
          <option value="PARTIALLY_PAID">Partially Paid</option>
          <option value="OVERDUE">Overdue</option>
          <option value="PAID">Paid</option>
          <option value="WAIVED">Waived</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
        <button
          type="submit"
          className="h-9 rounded-md border border-[#EAEAEA] bg-[#F7F8F7] px-4 text-sm font-medium"
        >
          Filter
        </button>
      </form>

      {invoices.length === 0 ? (
        <EmptyState
          icon={ReceiptIndianRupee}
          title="No rent invoices yet"
          description="Click Generate Invoices above to create invoices for all active tenancies."
        />
      ) : (
        <TableWrapper>
          <Table>
            <TableHead>
              <TableRow>
                <TableTh>Invoice #</TableTh>
                <TableTh>Period</TableTh>
                <TableTh>Tenant</TableTh>
                <TableTh>Property · Unit</TableTh>
                <TableTh>Due Date</TableTh>
                <TableTh>Status</TableTh>
                <TableTh className="text-right">Total</TableTh>
                <TableTh className="text-right">Paid</TableTh>
                <TableTh className="text-right">Outstanding</TableTh>
              </TableRow>
            </TableHead>
            <tbody>
              {invoices.map((inv) => (
                <TableRow key={inv.id}>
                  <TableTd>
                    <Link
                      href={`/rent/invoices/${inv.id}`}
                      className="font-medium text-[#176B52] hover:underline"
                    >
                      {inv.invoiceNumber}
                    </Link>
                  </TableTd>
                  <TableTd className="font-mono text-xs text-[#737373]">
                    {inv.billingPeriodKey}
                  </TableTd>
                  <TableTd>
                    <Link
                      href={`/tenants/${inv.tenant.id}`}
                      className="hover:underline"
                    >
                      {inv.tenant.fullName}
                    </Link>
                  </TableTd>
                  <TableTd className="text-[#737373]">
                    {inv.property.name} · {inv.unit.unitNumber}
                  </TableTd>
                  <TableTd className="text-[#737373]">
                    {formatDateIN(inv.dueDate)}
                  </TableTd>
                  <TableTd>
                    <Badge tone={getStatusTone(inv.status)}>
                      {inv.status.replaceAll("_", " ")}
                    </Badge>
                  </TableTd>
                  <TableTd className="text-right tabular-nums">
                    {formatINR(inv.totalAmount)}
                  </TableTd>
                  <TableTd className="text-right tabular-nums text-[#1F7A4D]">
                    {formatINR(inv.paidAmount)}
                  </TableTd>
                  <TableTd className="text-right font-semibold tabular-nums">
                    {formatINR(inv.outstandingAmount)}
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
