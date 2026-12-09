"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export function InvoiceActions({
  invoiceId,
  status,
  paidAmount,
}: {
  invoiceId: string;
  status: string;
  paidAmount: number;
}) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (status === "PAID" || status === "CANCELLED" || status === "WAIVED") {
    return null;
  }

  async function runAction(action: "WAIVE" | "CANCEL") {
    if (!reason.trim()) {
      setError("Please enter a reason for this action.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/rent/invoices/${invoiceId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Action failed");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error while updating invoice.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3 rounded-lg border border-[#EAEAEA] bg-white p-5">
      <h3 className="text-sm font-semibold text-[#171717]">
        Invoice Adjustments
      </h3>
      {error ? (
        <p className="text-xs text-[#B83A3A]">{error}</p>
      ) : null}
      <div>
        <Label>Reason / Note</Label>
        <Input
          placeholder="e.g., Owner goodwill waiver or billing correction"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={loading}
          onClick={() => runAction("WAIVE")}
        >
          Waive Remaining Balance
        </Button>
        {paidAmount === 0 ? (
          <Button
            type="button"
            variant="danger"
            disabled={loading}
            onClick={() => runAction("CANCEL")}
          >
            Cancel Invoice
          </Button>
        ) : null}
      </div>
    </div>
  );
}
