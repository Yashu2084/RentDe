"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { formatINR } from "@/lib/utils/money";

interface TenancyOption {
  id: string;
  tenantId: string;
  tenantName: string;
  propertyName: string;
  unitNumber: string;
  monthlyRent: number;
  openInvoices: Array<{
    id: string;
    invoiceNumber: string;
    billingPeriodKey: string;
    outstandingAmount: number;
  }>;
}

export function RecordPaymentForm({
  tenancies,
  defaultTenancyId,
}: {
  tenancies: TenancyOption[];
  defaultTenancyId?: string;
}) {
  const router = useRouter();
  const initialTenancyId = defaultTenancyId || tenancies[0]?.id || "";
  const initialTenancy = tenancies.find((t) => t.id === initialTenancyId);
  const initialOutstanding =
    initialTenancy?.openInvoices[0]?.outstandingAmount ??
    initialTenancy?.monthlyRent ??
    0;

  const [tenancyId, setTenancyId] = useState(initialTenancyId);
  const [amountReceived, setAmountReceived] = useState(
    initialOutstanding > 0 ? String(initialOutstanding) : ""
  );
  const [paymentDate, setPaymentDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [transactionReference, setTransactionReference] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeTenancy = tenancies.find((t) => t.id === tenancyId);

  function handleTenancyChange(nextId: string) {
    setTenancyId(nextId);
    const t = tenancies.find((x) => x.id === nextId);
    const suggested =
      t?.openInvoices[0]?.outstandingAmount ?? t?.monthlyRent ?? 0;
    setAmountReceived(suggested > 0 ? String(suggested) : "");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenancyId,
          amountReceived: Number(amountReceived),
          paymentDate,
          paymentMethod,
          transactionReference: transactionReference || null,
          notes: notes || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to record payment");
        return;
      }
      router.push(`/payments/${data.payment.id}`);
      router.refresh();
    } catch {
      setError("Network error while recording payment.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
      {error ? (
        <div className="rounded-md border border-[#F3CFCF] bg-[#FCEEEE] px-4 py-3 text-xs text-[#B83A3A]">
          {error}
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Payment Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="tenancyId">Tenant & Unit *</Label>
            <Select
              id="tenancyId"
              required
              value={tenancyId}
              onChange={(e) => handleTenancyChange(e.target.value)}
            >
              <option value="">Select tenancy...</option>
              {tenancies.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.tenantName} — {t.propertyName} Unit {t.unitNumber}
                </option>
              ))}
            </Select>
          </div>

          {activeTenancy && activeTenancy.openInvoices.length > 0 ? (
            <div className="rounded-md border border-[#EAEAEA] bg-[#F7F8F7] p-3 text-xs">
              <p className="font-semibold text-[#171717]">
                Open Invoices (auto-allocated oldest first):
              </p>
              <ul className="mt-1.5 space-y-1 text-[#737373]">
                {activeTenancy.openInvoices.map((inv) => (
                  <li key={inv.id} className="flex justify-between">
                    <span>
                      {inv.invoiceNumber} ({inv.billingPeriodKey})
                    </span>
                    <span className="font-medium text-[#171717] tabular-nums">
                      {formatINR(inv.outstandingAmount)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="text-xs text-[#737373]">
              No open invoices for this tenancy — payment will be stored as
              advance credit and auto-applied to future rent invoices.
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor="amountReceived">Amount Received (₹) *</Label>
              <Input
                id="amountReceived"
                type="number"
                step="0.01"
                min="1"
                required
                value={amountReceived}
                onChange={(e) => setAmountReceived(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="paymentDate">Payment Date *</Label>
              <Input
                id="paymentDate"
                type="date"
                required
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="paymentMethod">Payment Method *</Label>
              <Select
                id="paymentMethod"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value="UPI">UPI</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="NEFT">NEFT</option>
                <option value="IMPS">IMPS</option>
                <option value="CASH">Cash</option>
                <option value="CHEQUE">Cheque</option>
                <option value="OTHER">Other</option>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="transactionReference">
              Transaction Reference / UTR / Cheque No
            </Label>
            <Input
              id="transactionReference"
              placeholder="UPI/UTR 43291029381"
              value={transactionReference}
              onChange={(e) => setTransactionReference(e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              placeholder="Optional payment remarks..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex items-center justify-end gap-3">
        <Link href="/payments">
          <Button type="button" variant="outline">
            Cancel
          </Button>
        </Link>
        <Button type="submit" disabled={loading || !tenancyId}>
          {loading ? "Recording..." : "Record Payment & Generate Receipt"}
        </Button>
      </div>
    </form>
  );
}
